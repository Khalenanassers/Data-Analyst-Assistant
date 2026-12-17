
export type CsvRow = Record<string, string | number>;

export interface NumericStats {
  type: 'numeric';
  count: number;
  missing: number;
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
  q25: number;
  q75: number;
}

export interface CategoricalStats {
  type: 'categorical';
  count: number;
  missing: number;
  unique: number;
  valueCounts: Record<string, number>;
}

export type ColumnStats = NumericStats | CategoricalStats;

export interface StatisticalSummary {
  rowCount: number;
  columnCount: number;
  duplicateRows: number;
  columns: Record<string, ColumnStats>;
}

export interface CsvData {
  data: CsvRow[];
  headers: string[];
  stats: StatisticalSummary;
}

export interface PlotAnalysis {
    plotType: 'histogram' | 'barchart' | 'boxplot' | 'scatterplot' | 'comparative_boxplot';
    columns: string[];
    analysis: string;
}

export interface ColumnInsight {
    columnName: string;
    outlierAnalysis: string;
    distributionAnalysis: string;
}

export interface EnhancedEdaResult {
  summary: string;
  plotAnalyses: PlotAnalysis[];
  columnInsights: ColumnInsight[];
}

export interface CorrelationMatrix {
    headers: string[];
    matrix: number[][];
}

// Types for Goal-Driven Statistical Analysis
export interface StatisticalTestRecommendation {
    testName: string;
    reasoning: string;
    requiredVariables: string;
}

export interface StatisticalTestResult {
  testName: string;
  testStatistic: string;
  pValue: number;
  interpretation: string;
  businessConclusion: string;
}


// Types for Data Cleaning
export interface DataCleaningSuggestion {
    issueType: string;
    column: string;
    description: string;
    suggestedAction: string;
}

export interface DataCleaningResult {
    potentialBiases: string[];
    suggestions: DataCleaningSuggestion[];
}

// Final Report
export interface FinalReport {
    title: string;
    sections: {
        title: string;
        content: string;
    }[];
}