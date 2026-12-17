
import { GoogleGenAI, Type } from "@google/genai";
import type { StatisticalSummary, CsvRow, ColumnStats, EnhancedEdaResult, DataCleaningResult, CorrelationMatrix, FinalReport, StatisticalTestResult, StatisticalTestRecommendation } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getEnhancedEda = async (stats: StatisticalSummary, sampleData: CsvRow[], correlationMatrix: CorrelationMatrix): Promise<EnhancedEdaResult> => {
    
    const numericColumns = Object.entries(stats.columns)
        .filter(([,c]) => c.type === 'numeric')
        .map(([name]) => name);

    const categoricalColumns = Object.entries(stats.columns)
        .filter(([,c]) => c.type === 'categorical')
        .map(([name]) => name);
    
    let mostCorrelatedPair = ['', ''];
    let maxCorr = 0;
    if (correlationMatrix && correlationMatrix.matrix && correlationMatrix.headers.length > 1) {
        for(let i=0; i < correlationMatrix.matrix.length; i++) {
            for(let j=i+1; j < correlationMatrix.matrix.length; j++) {
                if (Math.abs(correlationMatrix.matrix[i][j]) > maxCorr) {
                    maxCorr = Math.abs(correlationMatrix.matrix[i][j]);
                    mostCorrelatedPair = [correlationMatrix.headers[i], correlationMatrix.headers[j]];
                }
            }
        }
    } else if (numericColumns.length >= 2) {
        mostCorrelatedPair = [numericColumns[0], numericColumns[1]];
    }


    const prompt = `
You are a senior data analyst. I have a dataset with the following statistical summary and data sample.

**Statistical Summary:**
${JSON.stringify(stats, null, 2)}

**Data Sample:**
${JSON.stringify(sampleData, null, 2)}

Your tasks:
1.  **Overall Summary**: Provide a concise, top-level EDA summary. Focus on data quality, key distributions, and initial insights.
2.  **Plot-Specific Analyses**: Provide specific, individual analyses for the following plots. Each analysis should be a short paragraph.
    - A histogram for the column "${numericColumns[0] || ''}".
    - A box plot for the column "${numericColumns[0] || ''}".
    - A bar chart for the column "${categoricalColumns[0] || ''}".
    - A scatter plot for the columns "${mostCorrelatedPair[0]}" and "${mostCorrelatedPair[1]}".
    - A comparative box plot for the most insightful numeric vs. categorical variable pairing. You must identify these two variables yourself.
3.  **Column Insights**: For each numeric column, provide a brief analysis of potential outliers and the shape of its distribution.

Return a single, valid JSON object that conforms to the provided schema. If a plot or column is not available, provide an empty analysis string and empty columns array.
`;

    const schema = {
        type: Type.OBJECT,
        properties: {
            summary: { type: Type.STRING },
            plotAnalyses: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        plotType: { type: Type.STRING, enum: ['histogram', 'barchart', 'boxplot', 'scatterplot', 'comparative_boxplot']},
                        columns: { type: Type.ARRAY, items: { type: Type.STRING } },
                        analysis: { type: Type.STRING }
                    },
                    required: ["plotType", "columns", "analysis"]
                }
            },
            columnInsights: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        columnName: { type: Type.STRING },
                        outlierAnalysis: { type: Type.STRING },
                        distributionAnalysis: { type: Type.STRING }
                    },
                    required: ["columnName", "outlierAnalysis", "distributionAnalysis"]
                }
            }
        },
        required: ["summary", "plotAnalyses", "columnInsights"]
    };

    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });
    
    return JSON.parse(response.text) as EnhancedEdaResult;
};


export const runStatisticalTest = async (testName: string, variables: string[], stats: StatisticalSummary): Promise<StatisticalTestResult> => {
    const prompt = `
You are an expert statistician executing a statistical test.
- Test to perform: ${testName}
- Variables: ${variables.join(', ')}
- Dataset Summary: ${JSON.stringify(stats, null, 2)}

Perform a conceptual analysis and return the results. Your estimations for the test statistic and p-value should be plausible based on the data summary.

Return a single, valid JSON object with the following structure:
- testName: The name of the test performed.
- testStatistic: A string representing the test statistic (e.g., "t = 2.34" or "χ² = 12.8").
- pValue: A plausible, estimated p-value (a number between 0 and 1).
- interpretation: A plain-language explanation of the result, focusing on the p-value.
- businessConclusion: An actionable, business-friendly conclusion.
`;

    const schema = {
        type: Type.OBJECT,
        properties: {
            testName: { type: Type.STRING },
            testStatistic: { type: Type.STRING },
            pValue: { type: Type.NUMBER },
            interpretation: { type: Type.STRING },
            businessConclusion: { type: Type.STRING },
        },
        required: ["testName", "testStatistic", "pValue", "interpretation", "businessConclusion"]
    };
    
    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: schema },
    });
    return JSON.parse(response.text) as StatisticalTestResult;
};

interface ReportInputs {
    eda: EnhancedEdaResult;
    cleaning: DataCleaningResult;
    stats: StatisticalTestResult | null;
}

export const getFinalReport = async (inputs: ReportInputs): Promise<FinalReport> => {
    const prompt = `
You are a data analysis consultant writing an executive summary.
Synthesize the following analysis results into a clear, concise, and business-ready report.

**1. Data Cleaning & Quality Summary:**
Potential Biases: ${inputs.cleaning.potentialBiases.join(', ') || 'None identified.'}
Key Cleaning Suggestions: ${inputs.cleaning.suggestions.slice(0, 3).map(s => `${s.issueType} in ${s.column}: ${s.suggestedAction}`).join('; ')}

**2. Exploratory Data Analysis (EDA) Summary:**
${inputs.eda.summary}
Key Insights: ${inputs.eda.columnInsights.slice(0, 3).map(c => `${c.columnName}: ${c.distributionAnalysis}`).join('; ')}

**3. Statistical Test Results (if available):**
${inputs.stats ? `A ${inputs.stats.testName} was performed, concluding that: ${inputs.stats.businessConclusion}` : 'No formal statistical tests were performed.'}

Your task is to generate a final report with a title and several sections (e.g., "Key Findings", "Data Quality Assessment", "Recommendations"). Each section should have a title and content written in clear, business-friendly language.

Return a single, valid JSON object that conforms to the provided schema.
`;
    const schema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING },
            sections: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        content: { type: Type.STRING },
                    },
                    required: ["title", "content"]
                }
            }
        },
        required: ["title", "sections"]
    };

    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: schema },
    });
    
    return JSON.parse(response.text) as FinalReport;
};

export const getStatisticalTestSuggestion = async (goal: string, selections: Record<string, string>): Promise<StatisticalTestRecommendation> => {
    const prompt = `
You are a statistics expert providing guidance.
A user has the following goal and has made these selections:
- Goal: ${goal}
- Selections: ${JSON.stringify(selections)}

Based on this, recommend the single most appropriate statistical test.
Provide:
1.  **testName**: The common name of the test (e.g., "Independent Samples T-Test", "Chi-Squared Test of Independence").
2.  **reasoning**: A one-sentence explanation of why this test is appropriate.
3.  **requiredVariables**: A description of the variable types needed (e.g., "One continuous dependent variable and one categorical independent variable with two groups.").

Return a single, valid JSON object.
`;
    const schema = {
        type: Type.OBJECT,
        properties: {
            testName: { type: Type.STRING },
            reasoning: { type: Type.STRING },
            requiredVariables: { type: Type.STRING }
        },
        required: ["testName", "reasoning", "requiredVariables"]
    };

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: schema },
    });
    
    return JSON.parse(response.text) as StatisticalTestRecommendation;
};

export const getDataCleaningSuggestions = async (stats: StatisticalSummary, sampleData: CsvRow[]): Promise<DataCleaningResult> => {
    const prompt = `
You are an expert data quality analyst. Analyze the following dataset summary and data sample for potential issues.

**Statistical Summary:**
${JSON.stringify(stats, null, 2)}

**Data Sample:**
${JSON.stringify(sampleData, null, 2)}

Your tasks:
1.  Identify potential biases in the dataset based on column names or data distributions. Examples: gender bias, sampling bias, etc. List them as an array of strings.
2.  Provide a list of specific data cleaning suggestions. For each suggestion, identify the issue type (e.g., "Missing Values", "Potential Outliers", "Inconsistent Formatting"), the affected column, a brief description, and a suggested action.

Return a single, valid JSON object that conforms to the provided schema.
`;
    const schema = {
        type: Type.OBJECT,
        properties: {
            potentialBiases: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
            },
            suggestions: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        issueType: { type: Type.STRING },
                        column: { type: Type.STRING },
                        description: { type: Type.STRING },
                        suggestedAction: { type: Type.STRING },
                    },
                    required: ["issueType", "column", "description", "suggestedAction"]
                }
            }
        },
        required: ["potentialBiases", "suggestions"]
    };

    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: schema },
    });
    
    return JSON.parse(response.text) as DataCleaningResult;
}
