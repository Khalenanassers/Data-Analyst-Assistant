
import React from 'react';
import type { DataCleaningResult } from '../types';
import { ShieldExclamationIcon, SparklesIcon } from './icons';

interface DataCleaningTabProps {
    result: DataCleaningResult | null;
}

export const DataCleaningTab: React.FC<DataCleaningTabProps> = ({ result }) => {
    if (!result) {
        return <p>Data cleaning analysis is not available.</p>;
    }

    const { potentialBiases, suggestions } = result;

    return (
        <div className="space-y-8">
            <section>
                <h2 className="text-3xl font-bold mb-4 text-text-primary flex items-center gap-2">
                    <SparklesIcon className="w-8 h-8 text-primary" /> AI Data Quality Assessment
                </h2>
                
                {potentialBiases.length > 0 && (
                    <div className="bg-amber-50 border border-amber-300 p-4 rounded-lg mb-6">
                        <h3 className="text-lg font-semibold text-amber-800 flex items-center gap-2">
                            <ShieldExclamationIcon className="w-6 h-6" /> Potential Bias Warning
                        </h3>
                        <p className="text-amber-700 mt-2">The AI has identified the following potential sources of bias in your dataset. These should be carefully considered as they may influence your analysis and model fairness:</p>
                        <ul className="list-disc list-inside text-amber-700 mt-2 pl-2">
                            {potentialBiases.map((bias, index) => (
                                <li key={index}>{bias}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <h3 className="text-2xl font-bold mb-4 text-text-primary">Cleaning Suggestions</h3>
                <div className="bg-surface p-4 rounded-lg border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="border-b border-border">
                                <tr>
                                    <th className="p-3 text-sm font-semibold text-text-secondary">Issue Type</th>
                                    <th className="p-3 text-sm font-semibold text-text-secondary">Column</th>
                                    <th className="p-3 text-sm font-semibold text-text-secondary">Description</th>
                                    <th className="p-3 text-sm font-semibold text-text-secondary">Suggested Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {suggestions.map((s, index) => (
                                    <tr key={index} className="border-b border-border last:border-b-0 hover:bg-surface-light">
                                        <td className="p-3 font-medium text-text-primary whitespace-nowrap">{s.issueType}</td>
                                        <td className="p-3 text-text-secondary font-mono">{s.column}</td>
                                        <td className="p-3 text-text-secondary">{s.description}</td>
                                        <td className="p-3 text-primary font-medium">{s.suggestedAction}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                     {suggestions.length === 0 && (
                        <p className="text-center text-text-secondary p-4">No specific cleaning suggestions were identified. The dataset appears to be relatively clean.</p>
                    )}
                </div>
            </section>
        </div>
    );
};
