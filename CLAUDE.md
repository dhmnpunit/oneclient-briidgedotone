# OneClient Development Notes

## Git Flow Workflow
We are using Git Flow workflow for this project:
- **Main branch**: Production-ready code
- **Feature branches**: All new features developed in `feature/*` branches
- **Current feature branch**: `feature/clerk-authentication`

## Development Workflow Approach
1. Use the simplest approach
2. The less lines of code the better
3. Stop after each step
4. Go back and review if it's working correctly
5. Make sure not to ruin any other working functionality
6. Provide a detailed summary
7. Ask for manual check and confirmation to proceed

## Authentication Implementation
Currently implementing Clerk authentication following the 4-phase plan:
- Phase 1: Foundation Setup (in progress)
- Phase 2: Role-Based System
- Phase 3: Business Logic Integration
- Phase 4: Advanced Features

## Important Notes
- Using simplest approach with minimal code
- Stopping after each step for verification
- Ensuring no existing functionality is broken
- Following the implementation plan in `/docs/authentication-implementation-plan.md`

## Environment Setup
- Clerk API keys need to be obtained from https://dashboard.clerk.com
- Replace placeholder keys in .env.local with actual keys

## Commit and Push Workflow
- i'll commit and push changes myself