# Community composition correction experiment (2026-12-31)

- Data: `raw.zip` with debate.org member profiles (https://zenodo.org/records/13887286, original data CC BY-NC-SA 3.0). Member data is not stored here, only totals.
- Run: `pip install numpy scipy` → `python3 -I experiment.py raw.zip r.json` → `python3 -I loo.py` in the same folder
- `result.json`: poll value and estimates per topic and method, mean errors, a simulated community experiment and an activity experiment
- The experiment uses the stance members chose themselves. It does not include the error that arises when an AI reads and scores posts.
- Poll questions do not mean exactly the same as the short issue names on debate.org.
- `loo.py` reads and updates `r.json` in the same folder. Run `lean.py` with `python3 -I lean.py result.json`.
