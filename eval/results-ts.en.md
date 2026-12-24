# Evaluation of the TypeScript version: English leads

Date: 2026-12-24  
Model: gemini-3.1-flash-lite, gemini-3.5-flash-lite  
Match with manual labels: **16/18** (89%)  
Failed runs: 0  
Average time per lead: 5.0 s

Leads: [test_leads.en.json](test_leads.en.json). Report of the n8n version: [results.md](results.md).

## Confusion matrix

Rows: how I labelled the lead by hand. Columns: what the agent decided.

| | hot | warm | cold | spam | duplicate |
|---|---|---|---|---|---|
| **hot** | 5 | · | · | · | · |
| **warm** | 1 | 4 | · | · | · |
| **cold** | · | 1 | 3 | · | · |
| **spam** | · | · | · | 3 | · |
| **duplicate** | · | · | · | · | 1 |

## Every lead

| ID | Expected | Agent | Score | Time, s | Tools | |
|---|---|---|---|---|---|---|
| T01 | hot | hot | 100 | 3.2 | company_history | ✓ |
| T02 | hot | hot | 85 | 5.2 | company_history | ✓ |
| T03 | hot | hot | 100 | 12.4 | company_history | ✓ |
| T04 | hot | hot | 100 | 2.2 | company_history | ✓ |
| T05 | hot | hot | 95 | 15.8 | company_history | ✓ |
| T06 | warm | warm | 68 | 3.9 | company_history | ✓ |
| T07 | warm | warm | 60 | 8.8 | company_history | ✓ |
| T08 | warm | hot | 80 | 2.9 | company_history | ✗  |
| T09 | warm | warm | 68 | 1.6 | - | ✓ |
| T10 | warm | warm | 53 | 3.7 | company_history | ✓ |
| T11 | cold | cold | 16 | 2.5 | - | ✓ |
| T12 | cold | cold | 20 | 1.0 | - | ✓ |
| T13 | cold | cold | 25 | 1.5 | - | ✓ |
| T14 | cold | warm | 45 | 7.8 | - | ✗  |
| T15 | spam | spam | 0 | 8.0 | company_history | ✓ |
| T16 | spam | spam | 0 | 7.0 | - | ✓ |
| T17 | spam | spam | 0 | 2.2 | - | ✓ |
| T18 | duplicate | duplicate | - | 0.0 | - | ✓ |
