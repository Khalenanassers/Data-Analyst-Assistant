
import type { CsvRow, StatisticalSummary, ColumnStats, NumericStats, CategoricalStats, CorrelationMatrix } from '../types';

declare const d3: any;

// A simple function to infer column type
const inferColumnType = (values: (string | number)[]): 'numeric' | 'categorical' => {
    let numericCount = 0;
    for (const value of values) {
        if (value === null || value === '') continue; // Ignore empty values for typing
        if (!isNaN(Number(value))) {
            numericCount++;
        }
    }
    // If more than 80% of non-empty values are numeric, treat as numeric
    const non_empty_values = values.filter(v => v !== null && v !== '').length;
    if (non_empty_values > 0 && (numericCount / non_empty_values) > 0.8) {
        return 'numeric';
    }
    return 'categorical';
};

const calculateNumericStats = (data: number[]): NumericStats => {
    const sortedData = [...data].sort((a, b) => a - b);
    const n = sortedData.length;
    if (n === 0) {
        return { type: 'numeric', count: 0, missing: 0, mean: 0, median: 0, stdDev: 0, min: 0, max: 0, q25: 0, q75: 0 };
    }
    const mean = data.reduce((a, b) => a + b, 0) / n;
    const median = n % 2 === 0 ? (sortedData[n / 2 - 1] + sortedData[n / 2]) / 2 : sortedData[Math.floor(n / 2)];
    const stdDev = Math.sqrt(data.map(x => Math.pow(x - mean, 2)).reduce((a, b) => a + b, 0) / n);
    const q1Index = Math.floor(n * 0.25);
    const q3Index = Math.floor(n * 0.75);
    
    return {
        type: 'numeric',
        count: 0, // will be replaced
        missing: 0, // will be replaced
        mean,
        median,
        stdDev,
        min: sortedData[0],
        max: sortedData[n - 1],
        q25: sortedData[q1Index],
        q75: sortedData[q3Index],
    };
};

const calculateCategoricalStats = (data: string[]): CategoricalStats => {
    const valueCounts = data.reduce((acc, val) => {
        acc[val] = (acc[val] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    return {
        type: 'categorical',
        count: 0, // will be replaced
        missing: 0, // will be replaced
        unique: Object.keys(valueCounts).length,
        valueCounts,
    };
};

export const processCsvData = (file: File): Promise<{ data: CsvRow[], headers: string[], stats: StatisticalSummary }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const text = event.target?.result as string;
                const parsedData = d3.csvParse(text);

                if (!parsedData || parsedData.length === 0) {
                    throw new Error("CSV file is empty or could not be parsed.");
                }

                const headers = parsedData.columns;
                const data: CsvRow[] = parsedData.map(row => {
                    const newRow: CsvRow = {};
                    for (const header of headers) {
                       const value = row[header];
                       newRow[header] = value === null || value === undefined ? '' : (isNaN(Number(value)) || value === '' ? value : Number(value));
                    }
                    return newRow;
                });
                
                // Calculate stats
                const rowCount = data.length;
                const columnCount = headers.length;
                // Simple duplicate check based on stringifying rows
                const rowStrings = new Set(data.map(row => JSON.stringify(row)));
                const duplicateRows = rowCount - rowStrings.size;

                const columnStats: Record<string, ColumnStats> = {};

                headers.forEach(header => {
                    const allValues = data.map(row => row[header]);
                    const columnType = inferColumnType(allValues);
                    const nonMissingValues = allValues.filter(v => v !== null && v !== '');
                    const missingCount = rowCount - nonMissingValues.length;

                    if (columnType === 'numeric') {
                        const numericData = nonMissingValues.map(v => Number(v));
                        const stats = calculateNumericStats(numericData);
                        stats.count = rowCount;
                        stats.missing = missingCount;
                        columnStats[header] = stats;
                    } else {
                        const stringData = nonMissingValues.map(v => String(v));
                        const stats = calculateCategoricalStats(stringData);
                        stats.count = rowCount;
                        stats.missing = missingCount;
                        columnStats[header] = stats;
                    }
                });

                const finalStats: StatisticalSummary = {
                    rowCount,
                    columnCount,
                    duplicateRows,
                    columns: columnStats,
                };
                
                resolve({ data, headers, stats: finalStats });

            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = (error) => reject(error);
        reader.readAsText(file);
    });
};

export const calculateCorrelationMatrix = (data: CsvRow[], headers: string[], stats: StatisticalSummary): CorrelationMatrix => {
    const numericHeaders = headers.filter(h => stats.columns[h]?.type === 'numeric');
    const n = numericHeaders.length;
    const matrix: number[][] = Array(n).fill(0).map(() => Array(n).fill(0));

    const numericData: Record<string, number[]> = {};
    numericHeaders.forEach(h => {
        numericData[h] = data.map(row => Number(row[h])).filter(v => !isNaN(v));
    });

    for (let i = 0; i < n; i++) {
        for (let j = i; j < n; j++) {
            const h1 = numericHeaders[i];
            const h2 = numericHeaders[j];
            
            if (i === j) {
                matrix[i][j] = 1.0;
                continue;
            }

            const x = numericData[h1];
            const y = numericData[h2];
            const len = Math.min(x.length, y.length);
            const meanX = (stats.columns[h1] as NumericStats).mean;
            const meanY = (stats.columns[h2] as NumericStats).mean;
            
            let numerator = 0;
            let sumSqX = 0;
            let sumSqY = 0;

            for (let k = 0; k < len; k++) {
                const dx = x[k] - meanX;
                const dy = y[k] - meanY;
                numerator += dx * dy;
                sumSqX += dx * dx;
                sumSqY += dy * dy;
            }

            const denominator = Math.sqrt(sumSqX) * Math.sqrt(sumSqY);
            const corr = denominator === 0 ? 0 : numerator / denominator;
            
            matrix[i][j] = corr;
            matrix[j][i] = corr;
        }
    }

    return { headers: numericHeaders, matrix };
};
