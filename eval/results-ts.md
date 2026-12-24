# Evaluation of the TypeScript version: Ukrainian leads

Date: 2026-12-24  
Model: gemini-3.1-flash-lite, gemini-3.5-flash-lite  
Match with manual labels: **16/18** (89%)  
Failed runs: 0  
Average time per lead: 3.6 s

Leads: [test_leads.json](test_leads.json). Report of the n8n version: [results.md](results.md).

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
| T01 | hot | hot | 100 | 3.0 | company_history | ✓ |
| T02 | hot | hot | 85 | 2.3 | company_history | ✓ |
| T03 | hot | hot | 100 | 2.7 | company_history | ✓ |
| T04 | hot | hot | 100 | 8.2 | company_history | ✓ |
| T05 | hot | hot | 90 | 2.3 | company_history | ✓ |
| T06 | warm | warm | 53 | 2.9 | company_history | ✓ |
| T07 | warm | warm | 65 | 9.2 | company_history | ✓ |
| T08 | warm | hot | 78 | 2.2 | company_history | ✗  |
| T09 | warm | warm | 68 | 1.8 | - | ✓ |
| T10 | warm | warm | 58 | 5.9 | company_history | ✓ |
| T11 | cold | cold | 11 | 1.7 | - | ✓ |
| T12 | cold | cold | 20 | 3.7 | - | ✓ |
| T13 | cold | warm | 45 | 3.5 | - | ✗  |
| T14 | cold | cold | 35 | 1.6 | - | ✓ |
| T15 | spam | spam | 0 | 4.1 | company_history | ✓ |
| T16 | spam | spam | 0 | 9.3 | - | ✓ |
| T17 | spam | spam | 0 | 0.9 | - | ✓ |
| T18 | duplicate | duplicate | - | 0.0 | - | ✓ |
