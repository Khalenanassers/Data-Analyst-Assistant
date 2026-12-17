
import React, { useState, useCallback } from 'react';
import { FileUpload } from './components/FileUpload';
import { Dashboard } from './components/Dashboard';
import { Loader } from './components/Loader';
import { processCsvData, calculateCorrelationMatrix } from './utils/analysis';
import type { CsvData, EnhancedEdaResult, CorrelationMatrix, DataCleaningResult, FinalReport, StatisticalTestResult } from './types';
import { getEnhancedEda, getDataCleaningSuggestions, getFinalReport, runStatisticalTest } from './services/geminiService';

const App: React.FC = () => {
    const [csvData, setCsvData] = useState<CsvData | null>(null);
    const [edaResult, setEdaResult] = useState<EnhancedEdaResult | null>(null);
    const [correlationMatrix, setCorrelationMatrix] = useState<CorrelationMatrix | null>(null);
    const [dataCleaningResult, setDataCleaningResult] = useState<DataCleaningResult | null>(null);
    const [statisticalTestResult, setStatisticalTestResult] = useState<StatisticalTestResult | null>(null);
    const [summaryReport, setSummaryReport] = useState<FinalReport | null>(null);
    
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [loadingMessage, setLoadingMessage] = useState<string>('');
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = useCallback(async (file: File) => {
        setIsLoading(true);
        setLoadingMessage('Parsing CSV and calculating statistics...');
        setError(null);
        // Reset all state
        setCsvData(null);
        setEdaResult(null);
        setCorrelationMatrix(null);
        setDataCleaningResult(null);
        setSummaryReport(null);
        setStatisticalTestResult(null);

        try {
            const { data, headers, stats } = await processCsvData(file);
            const processedCsvData = { data, headers, stats };
            setCsvData(processedCsvData);

            setLoadingMessage('Calculating correlation matrix...');
            const matrix = calculateCorrelationMatrix(data, headers, stats);
            setCorrelationMatrix(matrix);

            setLoadingMessage('Generating AI insights for EDA & Data Cleaning...');
            const [eda, cleaning] = await Promise.all([
                getEnhancedEda(stats, data.slice(0, 10), matrix),
                getDataCleaningSuggestions(stats, data.slice(0, 10))
            ]);
            
            setEdaResult(eda);
            setDataCleaningResult(cleaning);

        } catch (err)
 {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during file processing.');
        } finally {
            setIsLoading(false);
            setLoadingMessage('');
        }
    }, []);

    const handleStatisticalTest = useCallback(async (testName: string, variables: string[]) => {
        if (!csvData) return;
        setIsLoading(true);
        setLoadingMessage(`Running ${testName}...`);
        setError(null);
        setStatisticalTestResult(null);
        try {
            const result = await runStatisticalTest(testName, variables, csvData.stats);
            setStatisticalTestResult(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : `An error occurred while running ${testName}.`);
        } finally {
            setIsLoading(false);
        }
    }, [csvData]);

    const handleSummaryGeneration = useCallback(async () => {
        if (!csvData || !edaResult || !dataCleaningResult) return;
        setIsLoading(true);
        setLoadingMessage('Generating final summary report...');
        setError(null);
        setSummaryReport(null);
        try {
            const result = await getFinalReport({
                eda: edaResult,
                cleaning: dataCleaningResult,
                stats: statisticalTestResult,
            });
            setSummaryReport(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred while generating the report.');
        } finally {
            setIsLoading(false);
        }
    }, [csvData, edaResult, dataCleaningResult, statisticalTestResult]);

    const handleReset = () => {
      setCsvData(null);
      setEdaResult(null);
      setCorrelationMatrix(null);
      setDataCleaningResult(null);
      setSummaryReport(null);
      setStatisticalTestResult(null);
      setError(null);
      setIsLoading(false);
    };

    return (
        <div className="min-h-screen bg-background font-sans text-text-primary">
            <header className="bg-surface p-4 border-b border-border shadow-sm">
                <div className="container mx-auto flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-primary">Data Analyst AI Assistant</h1>
                    {csvData && (
                        <button 
                            onClick={handleReset} 
                            className="bg-primary hover:bg-primary-focus text-white font-bold py-2 px-4 rounded transition-colors duration-300"
                        >
                            Analyze New CSV
                        </button>
                    )}
                </div>
            </header>

            <main className="container mx-auto p-4 md:p-8">
                {isLoading && <Loader message={loadingMessage} />}
                
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative my-4" role="alert">
                        <strong className="font-bold">Error: </strong>
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}

                {!isLoading && !csvData && <FileUpload onFileSelect={handleFileSelect} />}
                
                {!isLoading && csvData && edaResult && dataCleaningResult && (
                    <Dashboard 
                        csvData={csvData} 
                        edaResult={edaResult}
                        correlationMatrix={correlationMatrix}
                        dataCleaningResult={dataCleaningResult}
                        statisticalTestResult={statisticalTestResult}
                        summaryReport={summaryReport}
                        onStatisticalTest={handleStatisticalTest}
                        onSummaryGeneration={handleSummaryGeneration}
                    />
                )}
            </main>
        </div>
    );
};

export default App;
