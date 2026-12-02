# Stock Trader

CS 4200 Class Project: an end-to-end stock trading app that combines a **neural network**, an **LLM**, and the **Assignment 1 trade planner**.

It looks at price history, predicts each stock's expected 20-day return, reads the news, builds a target portfolio, plans the cheapest trades to get there, and explains the plan in plain English.

> **The rule behind the design:** the code handles every number; the LLM only handles words. The LLM never sees a price and never produces a number used in a calculation.

## Run it

1. Download or clone this repository.
2. Double-click **`stock_trader.html`** to open it in a browser. No install is needed.
3. Click **Use sample data** (or load your own CSV files), then **Run the whole pipeline**.

The app works without an API key: the LLM runs "offline" and every sentiment score is 0.00. To use a real LLM, pick a provider in the LLM settings, paste a key, and click **Test connection**.

| Provider | Cost | Where to get a key |
|---|---|---|
| Groq | Free tier | console.groq.com/keys |
| Google Gemini | Free tier (low daily limit) | Google AI Studio |
| Ollama | Free, runs locally | No key needed |
| Anthropic (Claude) | Paid | platform.claude.com |
| OpenAI | Paid | platform.openai.com |
| Keyword scorer | Free, no API | A word-list stand-in, not an LLM |

API keys are never saved and are sent only to the chosen provider.

## The pipeline

| Stage | What happens | From |
|---|---|---|
| Features | Price and volume history becomes 6 numbers per stock per day | Assignment 2 |
| Prediction | A neural network estimates each stock's 20-day return | New |
| News | An LLM reads recent headlines and scores each stock's sentiment (−1 to +1) | New |
| Ranking | Predicted return and sentiment combine into a final score | New |
| Portfolio | Top picks are allocated equally across the available cash | Assignment 2 |
| Planning | A* search finds the cheapest legal sequence of trades | Assignment 1 |
| Explanation | An LLM writes the plan in plain English; the app checks it invented no numbers | New |

### Features (all from days *before* the decision date)
`ret5`, `ret20` (5- and 20-day returns), `px/ma50` (price ÷ 50-day average), `ma20/ma50`, `vol/avg20` (volume ÷ 20-day average), `volatility20`. The 7th network input is the LLM news sentiment. The label is the actual return over the next 20 trading days.

### Neural network
Written from scratch: 7 inputs → 32 → 16 → 1 output, ReLU, MSE loss, Adam optimiser, and early stopping on a validation set (the best epoch is restored). Layer sizes, learning rate and epochs can be set in the app.

## How it avoids leaking the future

- **Date split, not random:** train → 20-day gap → validation → 20-day gap → test. The gaps stop 20-day labels from reaching into the next block.
- **Scaler fitted on training rows only**, then reused for validation and test.
- **News filtered by timestamp:** only headlines published *before* the decision date count, never the same day. This is asserted in code.
- **Test set used once**, at the end.

## Results (sample data, Groq `gpt-oss-20b`)

| Model | Train acc. | Test acc. | vs baseline |
|---|---|---|---|
| Baseline (always "up") | 51.9% | 54.0% | – |
| Assignment 2 random forest | 67.1% | 51.1% | −2.9 pts |
| Neural network, sentiment zeroed | 55.5% | 54.7% | +0.7 pts |
| Neural network + LLM sentiment | 57.5% | 54.0% | +0.1 pts |

- The forest **overfit** (67% train vs 51% test).
- The network roughly **matched the baseline**, which is realistic for stock prediction.
- Adding LLM sentiment made **no measurable difference**; the gap is within noise for one test period. This is reported as a finding rather than tuned away.
- The explanation check caught the LLM writing a number that was not in its prompt, which is why the LLM is never trusted with numbers.

Results vary slightly between runs, because the LLM's scores vary.

## Self-tests

Click **Run self-tests** in the app, or run `node test.js`. The ten checks are:

1. Features don't change when future prices change (no look-ahead)
2. The split is chronological, with both embargo gaps
3. The scaler uses training rows only
4. No headline from the decision date or later is ever used
5. Backpropagation matches numerical gradients
6. The network can learn a known function
7. A deliberately planted leak is detected (accuracy jumps to ~97%)
8. Offline mode works with no LLM
9. The portfolio fits the budget, and the trade plan never goes below $0
10. The explanation check flags invented numbers

## Project structure

```
stock_trader.html     The complete app (open this)
src/core.js           Engine: data, features, split, scaler, neural network, forest, LLM calls, A* planner, self-tests
src/ui.js             The page's behaviour and results display
src/page.html         Page layout and styles
build.js              Rebuilds stock_trader.html from src/  (node build.js)
test.js               Runs the self-tests  (node test.js)
data/                 Synthetic sample price and news files
```

The sample data is **synthetic** (made-up stocks and headlines). To use real data, load a price CSV (date, symbol, close, volume; the Kaggle `all_stocks_5yr.csv` works as-is) and a news CSV (symbol, published timestamp, headline).
