# Evaluation results

Date: 2026-12-09 23:46  
Leads: 18  
Match with manual labels: **17/18** (94%)  
Failed runs: 0  
Average time per lead: 4.1 s

## Confusion matrix

Rows: how I labelled the lead by hand. Columns: what the agent decided.

| | hot | warm | cold | spam | duplicate |
|---|---|---|---|---|---|
| **hot** | 5 | · | · | · | · |
| **warm** | 1 | 4 | · | · | · |
| **cold** | · | · | 4 | · | · |
| **spam** | · | · | · | 3 | · |
| **duplicate** | · | · | · | · | 1 |

## Every lead

| ID | Expected | Agent | Score | Time, s | |
|---|---|---|---|---|---|
| T01 | hot | hot | 100 | 9.2 | ✓ |
| T02 | hot | hot | 85 | 4.7 | ✓ |
| T03 | hot | hot | 100 | 5.0 | ✓ |
| T04 | hot | hot | 100 | 4.6 | ✓ |
| T05 | hot | hot | 90 | 5.6 | ✓ |
| T06 | warm | warm | 68 | 3.3 | ✓ |
| T07 | warm | warm | 65 | 4.8 | ✓ |
| T08 | warm | hot | 73 | 2.7 | ✗  |
| T09 | warm | warm | 68 | 4.2 | ✓ |
| T10 | warm | warm | 60 | 8.6 | ✓ |
| T11 | cold | cold | 40 | 3.2 | ✓ |
| T12 | cold | cold | 20 | 3.0 | ✓ |
| T13 | cold | cold | 25 | 3.0 | ✓ |
| T14 | cold | cold | 35 | 2.8 | ✓ |
| T15 | spam | spam | 0 | 2.4 | ✓ |
| T16 | spam | spam | 0 | 2.7 | ✓ |
| T17 | spam | spam | 0 | 2.9 | ✓ |
| T18 | duplicate | duplicate | - | 1.3 | ✓ |
