# Data Analyst Assistant

An AI assistant that takes a CSV and returns a first analysis in minutes: data quality checks, exploratory charts with written interpretation, a guided statistical test, and a business summary.

## 🎯 Business Scenario

Most teams get a spreadsheet before they get an analyst. Someone has to decide whether the data is usable, what stands out in it, and which statistical test fits the question. That first pass is slow, and it is where bad assumptions get in.

This tool does the first pass. You upload a CSV. It profiles every column, flags quality and bias risks, draws the standard exploratory charts with a plain language reading beside each one, and helps you pick a statistical test by asking about your goal. At the end it writes a short report a manager can read.

It is built for the person who has to explain the result in a meeting, not only run it.

## 📁 Dataset

You bring the data. The app accepts one CSV file per session, uploaded by drag and drop or file picker.

| What the app does | How |
|---|---|
| Column type detection | A column is numeric if more than 80% of its non empty values parse as numbers. Otherwise it is categorical. |
| Numeric profile | Count, missing, mean, median, standard deviation, min, max, Q1, Q3 |
| Categorical profile | Count, missing, number of unique values, value counts |
| Dataset profile | Row count, column count, duplicate rows (exact match on the full row) |
| Correlation | Pearson matrix across all numeric columns |

**Data warnings**

- The Gemini model never sees your full file. It receives the computed summary statistics and the first 10 rows. Everything else stays in your browser. Check your own data policy before uploading sensitive files, because those 10 rows and the summary are sent to Google's API.
- Standard deviation is the population version (divides by n, not n minus 1). On small samples it will read slightly low.
- Quartiles use a simple index method, not interpolation. Expect small differences from Excel or pandas.
- The 80% rule means a numeric column with many text entries can be classified as categorical, and the reverse. Check the Type column in the Column Analysis table first.
- Empty cells in a numeric column enter the correlation as zeros, while the column mean ignores them. On columns with many gaps, the coefficients are distorted. Clean missing values first.

## 🔧 Tools and Libraries

| Tool | Why it is here |
|---|---|
| React 19 and TypeScript | Typed component structure. The data contracts live in `types.ts`. |
| Vite | Fast local dev server and build |
| Recharts | Histograms, bar charts, box plots, scatter plots and the correlation heatmap |
| D3 (CSV parsing only) | `d3.csvParse` reads the uploaded file |
| Tailwind CSS (CDN) | Styling without a build step for CSS |
| Google Gen AI SDK (`@google/genai`) | Calls Gemini with a JSON schema, so every AI response arrives in a fixed, typed shape |

Models in use: `gemini-3-pro-preview` for EDA, cleaning, test execution and the report. `gemini-3-flash-preview` for the test recommendation.

## 📊 Analysis Steps

1. **Upload** a CSV. The browser parses it and computes the column statistics and the correlation matrix locally.
2. **EDA and data cleaning run in parallel.** Gemini receives the statistics and 10 sample rows, and returns structured JSON.
3. **Data Cleaning tab.** Shows potential bias warnings (for example sampling or gender bias suggested by column names) and a table of issues with a suggested action for each.
4. **EDA and Statistical Testing tab.** Shows the dataset overview cards, a column table with AI notes on outliers and distribution, a histogram and box plot per numeric column, a frequency chart per categorical column, the correlation heatmap, a grouped box plot, and a scatter plot of the most correlated pair.
5. **Statistical Test Assistant.** Pick a goal (compare groups, test relationships, test distribution, test variance), answer one or two questions, and the app recommends a test with its reasoning. Choose variables and run it.
6. **Summary tab.** Combines the cleaning findings, the EDA summary and the test result into a titled report with sections.

## 📙 Business Report

Step 6 is the business report. The Summary tab produces it on demand: a title, then sections such as Key Findings, Data Quality Assessment and Recommendations, written in business language. It is generated from the earlier steps, so run the cleaning and EDA first and, if you want a test result in it, run a test before generating.

Because this repository is a tool and not a single case study, there is no fixed report to link. The report is created from whatever file you upload.

## ⚠️ Known Limitations

Read this before you trust a number.

- **The p-values are not calculated.** In `runStatisticalTest`, the prompt asks Gemini for a "conceptual analysis" with "plausible" estimates of the test statistic and p-value. The model does not execute the test on your rows. Treat the result as a guide to which test to consider and how to read it, not as evidence. For a decision that matters, run the test in R, Python or a statistics package on the full data.
- **The AI sees a sample, not the full file.** Its comments on outliers and distributions rest on the summary statistics and 10 rows.
- **Bias warnings are prompts, not tests.** The bias warnings come from column names and distributions as read by the model. They are prompts for a human to check.
- **Several components are empty placeholders.** `PredictionTab`, `MlTab`, `PcaTab`, `CorrelationTab`, `HypothesisTab`, `ReportTab` and `StatisticalAssistantTab` exist as empty files and are not used. The description in `metadata.json` mentions automated model evaluation. That is planned, not built.
- **The app has no tests.**

## 🚀 Run It Locally

You need Node.js and a Gemini API key.

```bash
git clone https://github.com/Khalenanassers/Data-Analyst-Assistant.git
cd Data-Analyst-Assistant
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

`services/geminiService.ts` reads the key from `process.env.API_KEY` and throws if it is missing. The current `vite.config.ts` does not pass that variable to the browser, so you need to add it before the app will start outside Google AI Studio. One way is a `define` entry in `vite.config.ts` that reads `GEMINI_API_KEY` from a `.env.local` file. A key placed in browser code is visible to anyone who opens the page, so use this setup for local work only. For a public deployment, move the Gemini calls behind a small server.

`index.html` references `/index.css`. That file is not in the repository, so the browser logs a 404 for it. The Tailwind CDN supplies the styling, so the layout is not affected.

## 🗂️ Project Structure

```
App.tsx                      State and the three async handlers (upload, test, report)
types.ts                     Data contracts for stats, EDA, cleaning, tests, report
utils/analysis.ts            CSV parsing, type inference, statistics, correlation
services/geminiService.ts    All Gemini prompts and JSON schemas
components/
  FileUpload.tsx             Drag and drop upload
  Dashboard.tsx              Tab shell
  DataCleaningTab.tsx        Bias warnings and cleaning table
  EdaTab.tsx                 Charts and column analysis
  StatisticalAnalysisTab.tsx Test recommendation and execution
  SummaryTab.tsx             Report generation
```

## 🛣️ Next

- Compute the statistical tests in code and let the model interpret the real output
- Pass the full file to the analysis, not the first 10 rows
- Build the Prediction and ML tabs that are currently stubs
- Move the API calls server side

## 👩‍💻 Author

**Khalena Nasser**, Business Intelligence and Strategy, Hamburg.
[khalenanasser.com](https://khalenanasser.com) · [LinkedIn](https://linkedin.com/in/khalenanassers)
