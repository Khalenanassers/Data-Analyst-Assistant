
import React from 'react';
import type { FinalReport } from '../types';
import { SparklesIcon } from './icons';

interface SummaryTabProps {
    onGenerate: () => void;
    report: FinalReport | null;
}

export const SummaryTab: React.FC<SummaryTabProps> = ({ onGenerate, report }) => {
    return (
         <div className="space-y-8">
            <section className="bg-surface p-6 rounded-lg border border-border text-center">
                <h2 className="text-2xl font-bold mb-2">Generate Summary</h2>
                <p className="text-text-secondary mb-4 max-w-2xl mx-auto">Generate a concise report that synthesizes all the key findings from your analysis across the Data Cleaning and EDA & Statistical Testing tabs.</p>
                <button onClick={onGenerate} className="bg-primary hover:bg-primary-focus text-white font-bold py-2 px-6 rounded-md transition-colors duration-300 flex items-center gap-2 mx-auto">
                    <SparklesIcon className="w-5 h-5"/>
                    Generate Summary Report
                </button>
            </section>

            {report && (
                <section className="bg-surface p-6 md:p-8 rounded-lg border border-border">
                    <div className="prose max-w-none prose-h1:text-primary prose-h1:text-3xl prose-h2:text-2xl prose-h2:border-b prose-h2:border-border prose-h2:pb-2 prose-p:text-text-primary prose-li:text-text-secondary">
                        <h1>{report.title}</h1>
                        {report.sections.map(section => (
                            <div key={section.title}>
                                <h2>{section.title}</h2>
                                <p className="whitespace-pre-wrap">{section.content}</p>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};
