
import React, { useState, useMemo, useEffect } from 'react';
import type { CsvData, ColumnStats, StatisticalTestResult, StatisticalTestRecommendation } from '../types';
import { getStatisticalTestSuggestion } from '../services/geminiService';
import { BeakerIcon, SparklesIcon } from './icons';

interface StatisticalAnalysisTabProps {
    csvData: CsvData;
    onRunTest: (testName: string, variables: string[]) => void;
    result: StatisticalTestResult | null;
}

const goals = {
    "Select a goal...": {},
    "Compare Groups": {
        "How many groups?": ["Two groups", "Three or more groups"],
        "Are the samples related?": ["Independent", "Paired / Repeated Measures"]
    },
    "Test Relationships/Associations": {
        "What are the variable types?": ["Continuous - Continuous", "Categorical - Categorical", "Continuous - Categorical"]
    },
    "Test Distribution Assumptions": {
        "What do you want to test?": ["Normality", "Goodness-of-fit"]
    },
    "Test Variance Differences": {
        "How many groups?": ["Two groups", "Three or more groups"]
    }
};

type Goal = keyof typeof goals;

const commonTests = [
    "Independent Samples T-Test",
    "Paired Samples T-Test",
    "ANOVA",
    "MANOVA",
    "Chi-Squared Test of Independence",
    "Pearson Correlation",
    "Spearman Correlation",
    "Simple Linear Regression",
    "Mann-Whitney U Test",
    "Wilcoxon Signed-Rank Test",
    "Kruskal-Wallis Test"
];

const Section: React.FC<{ title: string; children: React.ReactNode; }> = ({ title, children }) => (
    <section className="bg-surface p-6 rounded-lg border border-border">
        <h2 className="text-xl font-bold mb-4 text-primary">{title}</h2>
        {children}
    </section>
);


export const StatisticalAnalysisTab: React.FC<StatisticalAnalysisTabProps> = ({ csvData, onRunTest, result }) => {
    const [goal, setGoal] = useState<Goal>("Select a goal...");
    const [selections, setSelections] = useState<Record<string, string>>({});
    const [recommendation, setRecommendation] = useState<StatisticalTestRecommendation | null>(null);
    const [selectedTest, setSelectedTest] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [testInputs, setTestInputs] = useState<string[]>(Array(5).fill(''));

    useEffect(() => {
        if (recommendation) {
            setSelectedTest(recommendation.testName);
        }
    }, [recommendation]);

    const { stats } = csvData;
    const { numericColumns, categoricalColumns } = useMemo(() => {
        const numeric: string[] = [];
        const categorical: string[] = [];
        Object.entries(stats.columns).forEach(([name, colStats]: [string, ColumnStats]) => {
            if (colStats.type === 'numeric') numeric.push(name);
            else categorical.push(name);
        });
        return { numericColumns: numeric, categoricalColumns: categorical };
    }, [stats]);


    const handleGoalChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newGoal = e.target.value as Goal;
        setGoal(newGoal);
        setSelections({});
        setRecommendation(null);
        setSelectedTest('');
    };

    const handleSelectionChange = (question: string, answer: string) => {
        setSelections(prev => ({...prev, [question]: answer}));
        setRecommendation(null);
        setSelectedTest('');
    };

    const getRecommendation = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await getStatisticalTestSuggestion(goal, selections);
            setRecommendation(res);
        } catch(e) {
            setError(e instanceof Error ? e.message : 'Failed to get recommendation.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleRunTest = () => {
        if (!selectedTest) return;
        const activeInputs = testInputs.filter(Boolean);
        onRunTest(selectedTest, activeInputs);
    };

    const subQuestions = goals[goal] || {};
    const canGetRecommendation = Object.keys(subQuestions).length > 0 && Object.keys(selections).length === Object.keys(subQuestions).length;

    return (
        <div className="space-y-6">
            <Section title="Intelligent Decision Guide">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Step 1: What is your analytical goal?</label>
                        <select value={goal} onChange={handleGoalChange} className="w-full md:w-1/2 bg-surface-light border border-border rounded-md p-2">
                            {Object.keys(goals).map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                    </div>

                    {Object.entries(subQuestions).map(([question, options], index) => (
                         <div key={question}>
                            <label className="block text-sm font-medium text-text-secondary mb-1">Step {index + 2}: {question}</label>
                             <div className="flex flex-wrap gap-2">
                                {(options as string[]).map(opt => (
                                    <button
                                        key={opt}
                                        onClick={() => handleSelectionChange(question, opt)}
                                        className={`p-2 text-sm rounded-md border-2 transition-colors ${selections[question] === opt ? 'border-primary bg-primary/10 font-semibold' : 'border-border bg-surface-light hover:border-primary/50'}`}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                    
                    {canGetRecommendation && !recommendation && (
                         <button onClick={getRecommendation} disabled={isLoading} className="bg-primary hover:bg-primary-focus text-white font-bold py-2 px-6 rounded-md transition-colors duration-300 disabled:bg-gray-400">
                            {isLoading ? 'Getting Suggestion...' : 'Get Test Suggestion'}
                         </button>
                    )}
                </div>
            </Section>

            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">{error}</div>}

            {recommendation && (
                <Section title="AI Recommendation & Test Selection">
                    <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg space-y-3">
                        <h3 className="text-lg font-bold text-primary flex items-center gap-2">
                            <SparklesIcon className="w-6 h-6"/> AI Recommended Test
                        </h3>
                        <p className="text-2xl font-semibold text-text-primary">{recommendation.testName}</p>
                        <p className="text-text-secondary">{recommendation.reasoning}</p>
                        <p className="text-sm font-medium text-text-primary">Required Variables: <span className="font-normal text-text-secondary">{recommendation.requiredVariables}</span></p>
                    </div>
                    <div className="mt-6">
                        <label className="block text-sm font-medium text-text-secondary mb-1">Step 3: Select Test to Run</label>
                        <select value={selectedTest} onChange={(e) => setSelectedTest(e.target.value)} className="w-full md:w-1/2 bg-surface-light border border-border rounded-md p-2">
                            {!commonTests.includes(recommendation.testName) && <option key={recommendation.testName} value={recommendation.testName}>{recommendation.testName} (Recommended)</option>}
                            {commonTests.map(t => <option key={t} value={t}>{t}{t === recommendation.testName ? ' (Recommended)' : ''}</option>)}
                        </select>
                    </div>
                    <div className="mt-4 space-y-4">
                        <h3 className="text-md font-semibold">Select variables for '{selectedTest}':</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                             {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i}>
                                    <label className="block text-sm font-medium text-text-secondary mb-1">Variable {i + 1}</label>
                                    <select
                                        value={testInputs[i] || ''}
                                        onChange={e => setTestInputs(prev => { const next = [...prev]; next[i] = e.target.value; return next; })}
                                        className="w-full bg-surface-light border border-border rounded-md p-2"
                                    >
                                        <option value="">Select...</option>
                                        <optgroup label="Numeric">{numericColumns.map(c => <option key={c} value={c}>{c}</option>)}</optgroup>
                                        <optgroup label="Categorical">{categoricalColumns.map(c => <option key={c} value={c}>{c}</option>)}</optgroup>
                                    </select>
                                </div>
                            ))}
                        </div>
                        <button onClick={handleRunTest} disabled={!selectedTest} className="bg-primary hover:bg-primary-focus text-white font-bold py-2 px-6 rounded-md transition-colors duration-300 disabled:bg-gray-400">Run {selectedTest}</button>
                    </div>
                </Section>
            )}

            {result && (
                <Section title="Test Results">
                    <div className="bg-surface-light border border-border p-4 rounded-lg space-y-4">
                        <h3 className="text-lg font-bold text-primary flex items-center gap-2">
                            <BeakerIcon className="w-6 h-6" /> Results for {result.testName}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-surface p-3 rounded-md">
                                <p className="text-sm text-text-secondary">Test Statistic</p>
                                <p className="font-mono text-lg">{result.testStatistic}</p>
                            </div>
                            <div className="bg-surface p-3 rounded-md">
                                <p className="text-sm text-text-secondary">P-Value</p>
                                <p className="font-mono text-lg font-bold">{result.pValue.toFixed(4)}</p>
                            </div>
                        </div>
                        <div><h4 className="font-semibold">Interpretation</h4><p className="text-text-secondary">{result.interpretation}</p></div>
                        <div><h4 className="font-semibold">Business Conclusion</h4><p className="text-text-secondary">{result.businessConclusion}</p></div>
                    </div>
                </Section>
            )}
        </div>
    );
}
