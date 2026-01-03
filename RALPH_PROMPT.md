# Ralph Wiggum Task: V3 Prototype Integration

## Goal
Make `npm run build` succeed and have `/v3` route load real athlete data from Supabase.

## Context
- Prototype components copied from Google AI Studio to `src/components/v3/`
- Data transformer created at `src/lib/athleteTransformer.js`
- Supabase data hook created at `src/components/v3/useAthleteData.ts`
- The prototype uses TypeScript (.tsx), project was JavaScript (.jsx)
- TypeScript support added (tsconfig.json)

## Required Changes

### 1. Update AppV3.tsx imports
Replace:
```typescript
import { MOCK_ATHLETES } from './mockData';
```
With:
```typescript
import { useAthleteData } from './useAthleteData';
```

### 2. Update AppV3.tsx data loading
Replace the `MOCK_ATHLETES` constant with the hook:
```typescript
// Inside the App component:
const { athletes, loading, error, updateAthlete, addAthlete } = useAthleteData(activeCohort);
```

### 3. Fix TypeScript errors
- Add missing type imports
- Fix any type mismatches between prototype types and Supabase data
- The `types.ts` file has the Athlete interface

### 4. Fix component imports
- Components may reference `./mockData` - remove these
- Components may use relative imports that don't exist - fix paths
- geminiService.ts should use existing `src/lib/geminiClient.js` API key

### 5. Wire handlers to Supabase
- `handleUpdateAthlete` should call the `updateAthlete` from useAthleteData
- `handleAddAthlete` should call `addAthlete` from useAthleteData

## Success Criteria
1. `npm run build` completes without errors
2. Navigate to http://localhost:5173/v3
3. App shows athlete data from Supabase (not mock data)
4. Can click on an athlete to see details

## Don't Change
- Don't modify V1 or V2 components (in `src/components/` outside v3/)
- Don't change database schema
- Don't remove existing lib/ services

## Files to Focus On
- `src/components/v3/AppV3.tsx` (main app - replace MOCK_ATHLETES)
- `src/components/v3/useAthleteData.ts` (data hook)
- `src/components/v3/types.ts` (type definitions)
- `src/lib/athleteTransformer.js` (data transformation)

## When Complete
Output: `<promise>BUILD COMPLETE</promise>`
