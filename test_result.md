#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Mobile app for Holbox Island tourism. Bilingual (ES/EN). Categories (Taxis, Tours, Restaurants, Hotels, Shops, Pro Services, Beauty, Explore Nearby).
  Detail pages with multi-image gallery, business registration WhatsApp banner (+52 998 730 0652), Onboarding screen, "Creadores Digitales" footer. Custom logo as splash + app icon. Admin CRUD with auth.

backend:
  - task: "Hours field on Business model"
    implemented: true
    working: true
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: |
            Verified end-to-end via /app/backend_test.py against https://holbox-local.preview.emergentagent.com/api.
              • POST /api/businesses (admin) with body containing hours={"mon":"09:00-22:00","tue":"closed","wed":"10:00-18:00"} → 200 OK, response.hours preserved exactly as posted (deep equality match).
              • GET /api/businesses/{id} → response.hours equals what was POSTed (full dict, all 3 keys/values match).
              • PUT /api/businesses/{id} updating hours to {"mon":"08:00-20:00"} → 200 OK, response.hours updated correctly (old keys dropped, only mon present).
              • Subsequent GET confirms updated hours are persisted.
              • DELETE temp business → 200; resource cleanup successful.
            BusinessIn model exposes `hours: dict = Field(default_factory=dict)` so any week-day → time-string mapping is round-tripped via Mongo doc and returned by all Business endpoints.

  - task: "Multi-image support on Business endpoints (images: string[])"
    implemented: true
    working: true
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "All multi-image CRUD endpoints verified end-to-end."
        - working: true
          agent: "testing"
          comment: "Re-confirmed in regression run alongside hours field test: POST/PUT with images[] (3 then 1 base64 strings) returned exact arrays; DELETE → 200; GET deleted → 404."

  - task: "Public love endpoint POST /api/businesses/{id}/love"
    implemented: true
    working: true
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Increments business.loves and returns new total. No auth required. Working in supervisor logs (200 OK observed)."
        - working: true
          agent: "testing"
          comment: |
            Verified end-to-end via /app/backend_test.py against https://holbox-local.preview.emergentagent.com/api on a freshly created temp business.
              • 3 sequential POST /love calls returned loves=1, 2, 3 respectively (200 OK each).
              • Subsequent GET /api/businesses/{id} returns loves=3 (persistence confirmed).
              • POST /love on a non-existent UUID → 404 with detail "Business not found".
              • Endpoint is public (no Authorization header required).

  - task: "Public click tracking POST /api/businesses/{id}/click"
    implemented: true
    working: true
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Body {action: whatsapp|instagram|facebook|maps}, increments clicks.<action>. Validates action enum returning 400 on invalid value."
        - working: true
          agent: "testing"
          comment: |
            Verified via /app/backend_test.py.
              • action=whatsapp → 200, clicks.whatsapp=1
              • action=instagram → 200, clicks.instagram=1
              • action=facebook → 200, clicks.facebook=1
              • action=maps → 200, clicks.maps=1
              • action="invalid" → 400 with detail "Invalid action. Must be one of ['facebook', 'instagram', 'maps', 'whatsapp']" (mentions valid actions).
              • Body without `action` key → 422 (Pydantic validation, missing field).
              • GET /api/businesses/{id} after the four clicks returns clicks dict with all four counters set to 1.
              • Endpoint is public (no Authorization header required).

  - task: "Admin stats endpoint GET /api/businesses/{id}/stats"
    implemented: true
    working: true
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Admin-only endpoint that returns the loves and clicks dict for a specific business."
        - working: true
          agent: "testing"
          comment: |
            Verified via /app/backend_test.py.
              • Without auth → 401 {"detail": "Not authenticated"}.
              • With admin Bearer token → 200 with response keys exactly {id, name, loves, clicks}; loves=3 and clicks dict matches the increments performed in the same test run.
              • Cleanup DELETE of the temp business succeeded (200), and subsequent GET returned 404, confirming isolation.
              • (Non-admin user role not testable: only admin credentials are seeded, per review request – skipped intentionally.)
        - working: true
          agent: "testing"
          comment: |
            Ran /app/backend_test.py against EXPO_PUBLIC_BACKEND_URL=https://holbox-local.preview.emergentagent.com/api. 12/13 checks PASS.
            PASSED:
              • POST /auth/login admin (200, returns access_token + user)
              • POST /auth/login wrong password → 401
              • GET /businesses/featured (200, list of 5, items contain `image`)
              • GET /businesses (200, 30 items)
              • GET /businesses?category=taxis (200, 5 items, all category=taxis)
              • GET /businesses?zone=holbox (200, 27 items)
              • POST /businesses (admin) with images=[3 base64 strings] → 200, id returned, images array preserved exactly
              • PUT /businesses/{id} updating only images=[2 base64 strings] → 200, returned images match
              • GET /businesses/{id} after PUT → images array persisted exactly
              • DELETE /businesses/{id} (admin) → 200 {ok:true}; subsequent GET → 404
              • POST /businesses without auth → 401 (negative case)
            MINOR: GET /businesses/{existing_seeded_id} response did not include the `images` key for pre-seeded businesses (the seeded docs have no `images` field stored). The task description marks `images` as optional, so the API contract still holds. Newly created businesses correctly return `images: []` and any provided array. Frontend should treat missing `images` as empty array (already does). No functional impact on multi-image feature.

frontend:
  - task: "Custom logo applied to app icon, splash, header and home banner"
    implemented: true
    working: true
    file: "/app/frontend/app.json, /app/frontend/src/Header.tsx, /app/frontend/app/index.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "Logo applied. app.json was malformed JSON (broken splash plugin) — fixed. Logo now visible in header logo badge and as floating round badge over home banner. Verified via screenshot."

  - task: "Admin Edit screen multi-image gallery UI"
    implemented: true
    working: true
    file: "/app/frontend/app/admin/edit.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "Added pickMoreImages (allowsMultipleSelection, max 8), gallery preview with remove buttons, and add(+) button. Verified via screenshot, gallery section visible right below main image picker."

  - task: "WhatsApp registration CTA + Creadores Digitales footer in Home"
    implemented: true
    working: true
    file: "/app/frontend/app/index.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "Banner ¿Tienes un negocio? + WhatsApp button to wa.me/529987300652 verified. Footer with Creadores Digitales attribution shown."

  - task: "Onboarding screen with language toggle"
    implemented: true
    working: true
    file: "/app/frontend/app/onboarding.tsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "3-step onboarding shown to first-time visitors. ES/EN toggle and Saltar button verified via screenshot."

  - task: "Web SEO/OpenGraph + PWA manifest"
    implemented: true
    working: true
    file: "/app/frontend/app/+html.tsx, /app/frontend/public/manifest.webmanifest"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "Public web version: title, description, OpenGraph, Twitter cards, Apple touch-icon, theme-color, PWA manifest, locale es_MX. Verified meta tags exposed in DOM (og:image, og:description correct)."

  - task: "Share business via native Share + web fallback"
    implemented: true
    working: true
    file: "/app/frontend/app/business/[id].tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "Share button on detail page; uses navigator.share on web (with clipboard + prompt fallback) and React Native Share on mobile. Shares public URL /business/{id}. Verified visually."

  - task: "Business detail page with image gallery + actions"
    implemented: true
    working: true
    file: "/app/frontend/app/business/[id].tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "main"
          comment: "Detail page renders main image + extra images carousel with paging dots, contact actions and conditional non-taxi extras. Verified via screenshot."

metadata:
  created_by: "main_agent"
  version: "1.1"
  test_sequence: 2
  run_ui: false

test_plan:
  current_focus: []
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
    - agent: "main"
      message: |
        Frontend V2 features verified visually after fixing broken app.json and restarting Expo.
        Please retest backend POST/PUT /api/businesses with `images` array (base64) and confirm GET endpoints return them. Use admin creds in /app/memory/test_credentials.md.
    - agent: "testing"
      message: |
        Hours field regression complete – 28/28 backend checks PASS in /app/backend_test.py against https://holbox-local.preview.emergentagent.com/api.
          • NEW: Hours field on Business model
              - POST /api/businesses with hours={"mon":"09:00-22:00","tue":"closed","wed":"10:00-18:00"} → 200, response.hours preserved exactly.
              - GET /api/businesses/{id} → hours dict matches POST body.
              - PUT updating hours to {"mon":"08:00-20:00"} → 200, response.hours updated; subsequent GET confirms persistence.
              - DELETE temp business → 200; GET → 404.
          • Regression /love (3 sequential 200s, 1→2→3, 404 on bad id), /click (4 actions 200, invalid 400, missing 422), /stats (401 no-auth, 200 admin) – all PASS.
          • Featured + zone/category filters still work (featured=4 items, category=taxis=5 items, GET /businesses=30 items).
          • Multi-image POST/PUT/DELETE round-trip still preserves images[] arrays.
        No critical or minor issues observed. test_result.md updated with new task "Hours field on Business model" set working: true.
