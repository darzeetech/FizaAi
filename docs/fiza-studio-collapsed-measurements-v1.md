# Studio optional measurements

## Impact analysis
Measurements and dimensions are collapsed by default using native details/summary, and the section is hidden if no service piece has configured measurement fields. Existing measurement values and explicit generation consent remain unchanged when collapsed. No API, pricing, stock, payment, coin or database schema changes.

## Developer references and validation
`BusinessAIStudio` review step, `visualMeasurements`, `useVisualMeasurements`. No new logging or sensitive storage. Source review only; CI and browser QA pending. Verify collapsed initial state, expansion, retained values, consent, keyboard interaction, and services without configured fields. No deployment.
