
import React from 'react';
import type { CsvData, EnhancedEdaResult, CsvRow, NumericStats, ColumnStats, PlotAnalysis, CorrelationMatrix, StatisticalTestResult } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ScatterChart, Scatter, Label, ComposedChart, ReferenceLine } from 'recharts';
import { SparklesIcon } from './icons';
import { StatisticalAnalysisTab } from './StatisticalAnalysisTab';


interface EdaTabProps {
    csvData: CsvData;
    edaResult: EnhancedEdaResult;
    correlationMatrix: CorrelationMatrix | null;
    statisticalTestResult: StatisticalTestResult | null;
    onRunStatisticalTest: (testName: string, variables: string[]) => void;
}

const StatCard: React.FC<{ title: string; value: string | number }> = ({ title, value }) => (
    <div className="bg-surface p-4 rounded-lg shadow-sm border border-border text-center">
        <p className="text-sm text-text-secondary">{title}</p>
        <p className="text-2xl font-bold text-primary">{value}</p>
    </div>
);

const findAnalysis = (analyses: PlotAnalysis[], plotType: PlotAnalysis['plotType'], columns: string[]): string | null => {
    const found = analyses.find(a => 
        a.plotType === plotType && 
        a.columns.length === columns.length && 
        a.columns.every(c => columns.includes(c)) &&
        columns.every(c => a.columns.includes(c))
    );
    return found ? found.analysis : null;
};

const AnalysisBlock: React.FC<{ text: string | null }> = ({ text }) => {
    if (!text) return null;
    return (
        <div className="mt-2 text-sm text-text-secondary bg-surface-light p-3 rounded-md flex items-start gap-2">
            <SparklesIcon className="w-4 h-4 text-primary flex-shrink-0 mt-0.5"/>
            <p>{text}</p>
        </div>
    );
};

const HistogramChart: React.FC<{ data: CsvRow[], column: string }> = ({ data, column }) => {
    const numericData = data.map(row => Number(row[column])).filter(n => !isNaN(n));
    if (numericData.length === 0) return <p>No numeric data to display.</p>;
    const min = Math.min(...numericData);
    const max = Math.max(...numericData);
    const bins = 10;
    const binWidth = (max - min) / bins;

    const histogramData = Array(bins).fill(0).map((_, i) => ({
        name: `${(min + i * binWidth).toFixed(2)}`,
        value: 0,
    }));
    
    numericData.forEach(value => {
        const binIndex = Math.min(Math.floor((value - min) / binWidth), bins - 1);
        if(histogramData[binIndex]) {
           histogramData[binIndex].value++;
        }
    });

    return (
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={histogramData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0"/>
                <XAxis dataKey="name" stroke="#737373" angle={-45} textAnchor="end" height={50} />
                <YAxis stroke="#737373"/>
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}/>
                <Bar dataKey="value" fill="#6b2ddb" name="Frequency"/>
            </BarChart>
        </ResponsiveContainer>
    );
};

const BarChartComponent: React.FC<{ data: CsvRow[], column: string }> = ({ data, column }) => {
    const counts = data.reduce((acc, row) => {
        const value = String(row[column]);
        acc[value] = (Number(acc[value]) || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const chartData = Object.entries(counts).map(([name, value]) => ({ name, value })).slice(0, 15);

    return (
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0"/>
                <XAxis dataKey="name" stroke="#737373"/>
                <YAxis stroke="#737373"/>
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}/>
                <Bar dataKey="value" fill="#6b2ddb" name={column}/>
            </BarChart>
        </ResponsiveContainer>
    );
};

const BoxPlotComponent: React.FC<{ stats: NumericStats, title?: string }> = ({ stats, title }) => {
    const { min, q25, median, q75, max } = stats;
    const iqr = q75 - q25;
    const lowerWhisker = Math.max(min, q25 - 1.5 * iqr);
    const upperWhisker = Math.min(max, q75 + 1.5 * iqr);

    const data = [{ name: title || '', box: [q25, q75], whiskers: [lowerWhisker, upperWhisker] }];

    return (
        <div className="w-full">
            {title && <p className="text-center font-medium text-text-secondary text-sm">{title}</p>}
            <ResponsiveContainer width="100%" height={150}>
                <ComposedChart data={data} layout="vertical" margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <XAxis type="number" domain={['dataMin', 'dataMax']} stroke="#737373"/>
                    <YAxis type="category" dataKey="name" hide />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }} formatter={(value: any, name: any, props: any) => {
                        return [
                            `Max: ${max.toFixed(2)}`,
                            `Q3: ${q75.toFixed(2)}`,
                            `Median: ${median.toFixed(2)}`,
                            `Q1: ${q25.toFixed(2)}`,
                            `Min: ${min.toFixed(2)}`
                        ];
                    }}/>
                    <Bar dataKey="box" fill="#6b2ddb" barSize={50} />
                    <ReferenceLine x={median} stroke="white" strokeWidth={2} />
                    <ReferenceLine x={lowerWhisker} stroke="#545454" strokeDasharray="3 3" />
                    <ReferenceLine x={upperWhisker} stroke="#545454" strokeDasharray="3 3" />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}

const ComparativeBoxPlotComponent: React.FC<{data: CsvRow[], numericCol: string, categoricalCol: string}> = ({ data, numericCol, categoricalCol }) => {
    // FIX: Provide a generic type to `reduce` to ensure `groupedData` is correctly typed.
    const groupedData = data.reduce<Record<string, number[]>>((acc, row) => {
        const category = String(row[categoricalCol]);
        if (!acc[category]) {
            acc[category] = [];
        }
        const value = Number(row[numericCol]);
        if (!isNaN(value)) {
            acc[category].push(value);
        }
        return acc;
    }, {});

    // FIX: Filter out groups with no valid numeric data to prevent calculations on empty arrays,
    // which would result in `undefined` stats and cause a runtime error with `.toFixed()`.
    const groupStats: { category: string, stats: NumericStats }[] = Object.entries(groupedData)
    .filter(([, values]) => values.length > 0)
    .map(([category, values]: [string, number[]]) => {
        const sorted = values.sort((a,b) => a - b);
        const q25 = sorted[Math.floor(sorted.length * 0.25)];
        const median = sorted[Math.floor(sorted.length * 0.5)];
        const q75 = sorted[Math.floor(sorted.length * 0.75)];
        return {
            category,
            stats: {
                // FIX: Use `as const` to ensure the type is inferred as the literal 'numeric' instead of `string`.
                type: 'numeric' as const,
                min: sorted[0],
                q25,
                median,
                q75,
                max: sorted[sorted.length-1],
                mean: sorted.reduce((a,b) => a+b, 0) / sorted.length,
                count: sorted.length,
                missing: 0,
                stdDev: 0, // Simplified for viz
            }
        };
    }).slice(0, 5); // Limit to 5 categories for readability

    if (groupStats.length === 0) return <p className="text-text-secondary">Not enough data to generate comparative box plots.</p>;
    
    return (
        <div className="flex flex-col md:flex-row gap-4 justify-center items-center overflow-x-auto">
            {groupStats.map(group => (
                <div key={group.category} className="p-2 border border-border rounded-lg bg-surface-light min-w-[250px]">
                    <BoxPlotComponent stats={group.stats} title={group.category} />
                </div>
            ))}
        </div>
    );
};

const ScatterPlotComponent: React.FC<{data: CsvRow[], xCol: string, yCol: string}> = ({ data, xCol, yCol }) => (
    <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0"/>
            <XAxis type="number" dataKey={xCol} name={xCol} stroke="#737373">
                <Label value={xCol} offset={-15} position="insideBottom" />
            </XAxis>
            <YAxis type="number" dataKey={yCol} name={yCol} stroke="#737373">
                <Label value={yCol} angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
            </YAxis>
            <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}/>
            <Scatter name="Data" data={data} fill="#6b2ddb" opacity={0.6} />
        </ScatterChart>
    </ResponsiveContainer>
);

const CorrelationHeatmap: React.FC<{ correlationMatrix: CorrelationMatrix }> = ({ correlationMatrix }) => {
    const { headers, matrix } = correlationMatrix;
    const getBackgroundColor = (value: number): string => {
        if (isNaN(value)) return '#f1f5f9';
        const alpha = Math.abs(value);
        if (value > 0) return `rgba(107, 45, 219, ${alpha})`;
        return `rgba(255, 99, 132, ${alpha})`;
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse">
                <thead>
                    <tr>
                        <th className="p-2 border border-border bg-surface sticky left-0 z-10"></th>
                        {headers.map(h => <th key={h} className="p-2 border border-border text-sm font-semibold">{h}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {matrix.map((row, i) => (
                        <tr key={headers[i]}>
                            <th className="p-2 border border-border text-sm font-semibold text-left sticky left-0 bg-surface z-10">{headers[i]}</th>
                            {row.map((val, j) => (
                                <td 
                                    key={`${headers[i]}-${headers[j]}`} 
                                    className="p-2 border border-border text-center font-mono text-sm w-16 h-16"
                                    style={{ 
                                        backgroundColor: getBackgroundColor(val), 
                                        color: Math.abs(val) > 0.6 ? 'white' : 'inherit'
                                    }}
                                    title={`Correlation(${headers[i]}, ${headers[j]}): ${val.toFixed(3)}`}
                                >
                                    {val.toFixed(2)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export const EdaTab: React.FC<EdaTabProps> = ({ csvData, edaResult, correlationMatrix, statisticalTestResult, onRunStatisticalTest }) => {
    const { stats, data } = csvData;
    const comparativeBoxPlotAnalysis = edaResult.plotAnalyses.find(p => p.plotType === 'comparative_boxplot');

    return (
        <div className="space-y-8">
            <section>
                <h2 className="text-3xl font-bold mb-4 text-text-primary">Dataset Overview</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <StatCard title="Total Rows" value={stats.rowCount} />
                    <StatCard title="Total Columns" value={stats.columnCount} />
                    <StatCard title="Duplicate Rows" value={stats.duplicateRows} />
                    <StatCard title="Missing Values" value={Object.values(stats.columns).reduce((acc: number, col: ColumnStats) => acc + col.missing, 0)} />
                </div>
            </section>
            
            <section>
                <h2 className="text-3xl font-bold mb-4 text-text-primary">AI-Powered Summary</h2>
                <div className="bg-surface p-6 rounded-lg border border-border prose max-w-none prose-p:text-text-primary prose-headings:text-text-primary">
                    <p>{edaResult.summary}</p>
                </div>
            </section>
            
            <section>
                <h2 className="text-3xl font-bold mb-4 text-text-primary">Column Analysis</h2>
                <div className="bg-surface rounded-lg border border-border overflow-x-auto">
                     <table className="w-full text-left">
                        <thead className="border-b border-border">
                            <tr>
                                <th className="p-3 text-sm font-semibold text-text-secondary">Column</th>
                                <th className="p-3 text-sm font-semibold text-text-secondary">Type</th>
                                <th className="p-3 text-sm font-semibold text-text-secondary">Missing</th>
                                <th className="p-3 text-sm font-semibold text-text-secondary">Mean / Unique</th>
                                <th className="p-3 text-sm font-semibold text-text-secondary">Std Dev / Top Value</th>
                                <th className="p-3 text-sm font-semibold text-text-secondary">Distribution & Outliers (AI)</th>
                            </tr>
                        </thead>
                        <tbody>
                             {Object.entries(stats.columns).map(([colName, colStats]: [string, ColumnStats]) => {
                                 const insight = edaResult.columnInsights.find(c => c.columnName === colName);
                                 return (
                                    <tr key={colName} className="border-b border-border last:border-b-0 hover:bg-surface-light">
                                        <td className="p-3 font-semibold text-primary">{colName}</td>
                                        <td className="p-3 text-text-secondary capitalize">{colStats.type}</td>
                                        <td className="p-3 text-text-secondary">{colStats.missing} ({((colStats.missing / stats.rowCount) * 100).toFixed(1)}%)</td>
                                        {colStats.type === 'numeric' ? (
                                            <>
                                                <td className="p-3 font-mono text-sm">{colStats.mean.toFixed(2)}</td>
                                                <td className="p-3 font-mono text-sm">{colStats.stdDev.toFixed(2)}</td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="p-3 font-mono text-sm">{colStats.unique}</td>
                                                <td className="p-3 font-mono text-sm">{Object.keys(colStats.valueCounts)[0]}</td>
                                            </>
                                        )}
                                        <td className="p-3 text-text-secondary text-sm max-w-xs">
                                            {insight && (
                                                <>
                                                    <p><strong>Distribution:</strong> {insight.distributionAnalysis}</p>
                                                    <p><strong>Outliers:</strong> {insight.outlierAnalysis}</p>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                )
                             })}
                        </tbody>
                    </table>
                </div>
            </section>

            <section>
                 <h2 className="text-3xl font-bold mb-4 text-text-primary">Univariate Visualization</h2>
                 <div className="space-y-6">
                    {Object.entries(stats.columns).map(([colName, colStats]: [string, ColumnStats]) => (
                        <div key={colName} className="bg-surface p-6 rounded-lg border border-border">
                            <h3 className="text-xl font-semibold mb-3 text-primary">{colName}</h3>
                            {colStats.type === 'numeric' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="text-lg font-medium mb-2 text-text-primary">Distribution (Histogram)</h4>
                                        <HistogramChart data={data} column={colName} />
                                        <AnalysisBlock text={findAnalysis(edaResult.plotAnalyses, 'histogram', [colName])} />
                                    </div>
                                     <div>
                                        <h4 className="text-lg font-medium mb-2 text-text-primary">Summary (Box Plot)</h4>
                                        <BoxPlotComponent stats={colStats as NumericStats} />
                                         <AnalysisBlock text={findAnalysis(edaResult.plotAnalyses, 'boxplot', [colName])} />
                                    </div>
                                </div>
                            )}
                            {colStats.type === 'categorical' && (
                                <div>
                                    <h4 className="text-lg font-medium mb-2 text-text-primary">Frequency Distribution</h4>
                                    <BarChartComponent data={data} column={colName} />
                                    <AnalysisBlock text={findAnalysis(edaResult.plotAnalyses, 'barchart', [colName])} />
                                </div>
                            )}
                        </div>
                    ))}
                 </div>
            </section>

            <section>
                 <h2 className="text-3xl font-bold mb-4 text-text-primary">Bivariate Analysis & Statistical Testing</h2>
                 <div className="bg-surface p-6 rounded-lg border border-border space-y-8">
                    <div>
                        <h3 className="text-xl font-semibold mb-3 text-primary">Correlation Heatmap</h3>
                        {correlationMatrix && correlationMatrix.headers.length > 0 ? (
                            <CorrelationHeatmap correlationMatrix={correlationMatrix} />
                        ) : (
                            <p className="text-text-secondary">No numeric columns available for a correlation heatmap.</p>
                        )}
                    </div>

                    {comparativeBoxPlotAnalysis && comparativeBoxPlotAnalysis.columns.length === 2 && (
                    <div>
                        <h3 className="text-xl font-semibold mb-3 text-primary">Grouped Distribution Analysis</h3>
                        <h4 className="text-lg font-medium mb-2 text-text-primary">{comparativeBoxPlotAnalysis.columns[0]} by {comparativeBoxPlotAnalysis.columns[1]}</h4>
                        <ComparativeBoxPlotComponent data={data} numericCol={comparativeBoxPlotAnalysis.columns[0]} categoricalCol={comparativeBoxPlotAnalysis.columns[1]} />
                        <AnalysisBlock text={comparativeBoxPlotAnalysis.analysis} />
                    </div>
                    )}

                    <div>
                        <h3 className="text-xl font-semibold mb-3 text-primary">Relationship Scatter Plots</h3>
                        {edaResult.plotAnalyses.filter(p => p.plotType === 'scatterplot' && p.columns.length === 2).map(plot => (
                             <div key={plot.columns.join('-')} className="mt-4">
                                <h4 className="text-lg font-medium mb-2 text-text-primary">{plot.columns[0]} vs. {plot.columns[1]}</h4>
                                <ScatterPlotComponent data={data} xCol={plot.columns[0]} yCol={plot.columns[1]} />
                                <AnalysisBlock text={plot.analysis} />
                             </div>
                         ))}
                         {edaResult.plotAnalyses.filter(p => p.plotType === 'scatterplot').length === 0 && (
                             <p className="text-text-secondary">No strong correlations found between numeric variables to display scatter plots.</p>
                         )}
                    </div>
                    <div>
                         <h3 className="text-xl font-semibold mb-3 text-primary">Statistical Test Assistant</h3>
                         <StatisticalAnalysisTab csvData={csvData} onRunTest={onRunStatisticalTest} result={statisticalTestResult} />
                    </div>
                 </div>
            </section>
        </div>
    );
};
