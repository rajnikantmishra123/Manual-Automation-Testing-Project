# Team Git Branching & Merge Guide

Team members: **bushra**, **gayatri**, **akshta**, **rajnikant**, **vrushali**

## 1. Create & Switch to Your Own Branch

Before writing or editing code, create your personal branch from `main`:

```powershell
git checkout main
git pull origin main
git checkout -b bushra        # replace with: gayatri / akshta / rajnikant / vrushali
```

## 2. Where to Add Your Files

- **Manual Test Cases / Docs**: `docs/<your-name>/`
- **External Test Data (JSON / Excel)**: `data/`
- **Feature Files**: `features/<module>.feature`
- **Step Definitions**: `stepDefinitions/<module>.steps.js`
- **POM Classes**: `pages/BaseClass/`, `pages/PageObject/`, `pages/PageAction/`
- **Shared Helpers / Hooks**: Reuse existing `hooks/hooks.js` and `utils/` (do not duplicate hooks).

## 3. Verify Locally Before Pushing

```powershell
npx cucumber-js --dry-run
npx cucumber-js --tags "@YourTag" --world-parameters '{\"headless\":true,\"browser\":\"chromium\"}'
```

## 4. Commit & Push to Your Branch

```powershell
git status
git add .
git commit -m "Add <module> BDD scenarios and POM by <your-name>"
git push -u origin <your-name>
```

## 5. Merge Into `main`

Once your branch is pushed and reviewed:

### Option A — GitHub Pull Request (Recommended)
1. Open the repository on GitHub.
2. Click **Compare & pull request** for `<your-name>` -> `main`.
3. Resolve any conflicts if shown, then click **Merge pull request**.

### Option B — Local Merge
```powershell
git checkout main
git pull origin main
git merge <your-name>
npx cucumber-js --dry-run
git push origin main
```
