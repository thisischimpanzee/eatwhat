Build a runnable V1 web app called “吃啥” from scratch. Do not ask questions. Inspect the current repo first; if empty, initialize the project. Implement, run checks, fix errors, and stop only when V1 works.

GOAL
A lightweight lunch-decision game for office workers:
打开 → 选人数 → 选人均预算 → 获取当前位置 → 选距离 → 随机 Pick →老虎机动画 → 餐厅结算 → 去吃饭。

STACK
- Next.js + TypeScript + Tailwind CSS
- Responsive, desktop + mobile
- Keep dependencies minimal
- No login/database/admin system
- Use server-side API route for AMap requests; never expose the Web Service API key to the browser

VISUAL
Create an original 16-bit / retro side-scrolling game aesthetic inspired by classic platform games, but DO NOT copy Mario/Nintendo characters, logos, sprites, blocks, sounds or copyrighted assets.
Scene: cheerful lunchtime pixel city with office buildings, restaurants, street, trees and a small office-worker character.
Bright blue sky, green/red/yellow accents, chunky pixel borders, pixel shadows.
Chinese UI.
Keep the screen clean. It should feel like a tiny game, not a restaurant-search website.
No unnecessary navbar/sidebar/footer.

MAIN SCREEN
Title:
“吃啥”
Subtitle:
“最大的职场难题，不是工作，是中午吃什么。”

Controls:
1. 人数: 1-20, +/- control, default 2
2. 人均预算:
   - ¥0-30
   - ¥30-50
   - ¥50-100
   - ¥100+
3. Location:
   - request browser Geolocation
   - show loading/success/error state
4. 距离:
   - 500m
   - 1km
   - 2km
   - default 1km
5. Large primary CTA:
   “🎲 开始选饭！”

AMAP
Use AMap/高德 Web Service POI around-search from a SERVER endpoint.
Environment variable:
AMAP_API_KEY=
Use latitude/longitude + selected radius and query nearby restaurants/餐饮服务.
Normalize returned POIs into:
id, name, address, category, distance, location.

Do not fabricate an exact restaurant price when AMap does not provide reliable per-person pricing.
Implement an estimated price range based on restaurant category:
- 快餐/小吃/面/粉 → 0-30 or 30-50
- 咖啡/轻食 → 30-50
- 普通中餐/日韩料理 → 50-100
- 火锅/烧烤/西餐/特色餐厅 → 50-100 or 100+
Clearly label it “预估人均” in result UI.

FILTER + PICK
Filter candidates by:
- radius
- selected estimated budget range
- restaurant/food related POIs only

Then weighted-random pick.
Prefer closer restaurants slightly, but keep real randomness.
Do NOT always select the nearest/highest-ranked restaurant.

Cache/current candidate list client-side so “再摇一次” does not make another AMap call.
Exclude previously selected restaurants from subsequent rolls.

SLOT MACHINE
This is the key interaction.

After clicking “开始选饭”:
- transition into a large pixel-art slot machine / restaurant picker
- restaurant names rapidly scroll vertically inside the slot window
- total animation ~2.5-3 seconds
- fast → slower → very slow → SNAP to selected restaurant
- add subtle screen shake at final stop
- pixel flash/particles at selection
- optional lightweight synthesized retro sound using Web Audio API; include sound toggle and never require an external copyrighted audio file
- prevent repeated clicks while rolling

Sequence:
READY!
3
2
1
PICK!

Then restaurant names cycle rapidly.

RESULT
After the slot stops, open an RPG/arcade-style result panel:

★ LUNCH GET! ★
[Restaurant name]

[category]
预估人均: ¥xx-xx
距离: xxxm
步行: 约 x 分钟
[address]

Primary:
“🍴 就吃这个”

Secondary:
“😭 真的不行，再摇一次”

Estimate walking time using roughly 80m/min.

Retry personality:
- first result: normal
- after first retry show: “再给你一次机会。”
- after second retry show: “最后一次了！”
- third result: “不许挑了，就它。”
After third result, remove/disable retry.

“就吃这个” should open AMap navigation/map using the selected POI coordinates where practical.

EMPTY/ERROR STATES
Handle:
- geolocation permission denied
- AMap API failure
- no restaurants in selected range
- no restaurant matches price filter
- insufficient candidates for another roll

Give friendly Chinese messages and recovery actions.

MOCK MODE
The app MUST remain fully demoable without an AMap API key.
If AMAP_API_KEY is missing, use a local mock restaurant dataset with at least 20 realistic fictional restaurants across different food types/prices/distances.
Clearly keep mock implementation separated so real AMap data automatically replaces it when the key exists.
Do not show technical/mock warnings in the main game UI.

ENGINEERING
- Clean component structure, but do not over-engineer
- No global state framework unless truly necessary
- CSS animations or Framer Motion only if needed
- Avoid unnecessary packages
- No external copyrighted pixel assets
- Use CSS-created/simple original visual elements where possible
- API/network errors must not crash UI
- Environment example file with AMAP_API_KEY
- README with exact local setup instructions

ACCEPTANCE CRITERIA
A fresh user can:
1. Open the page
2. Adjust people count
3. Select budget
4. Allow location
5. Select 500m/1km/2km
6. Click 开始选饭
7. Watch a convincing slot-machine animation
8. Receive one restaurant result
9. Retry without another API request
10. Get maximum 3 picks
11. Click 就吃这个 to open the map/navigation
12. Complete the entire flow using mock data when no AMap key exists

IMPORTANT
Prioritize game feel and visual quality over adding features.
The slot-machine animation and result reveal should feel polished and fun.
Do not turn this into a dashboard.
Do not add authentication, favorites, reviews, AI recommendations, analytics or admin pages.
Do not redesign the requirements.
Do not stop after scaffolding.

When implementation is finished:
- run lint/typecheck/build as available
- fix errors
- verify the main flow
- provide a concise summary of files changed, commands run, and anything I need to configure
- then STOP.