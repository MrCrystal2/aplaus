# [1.6.0](https://github.com/MrCrystal2/aplaus/compare/v1.5.0...v1.6.0) (2026-12-16)


### Features

* terminarz na lekcjach planu, aktualnosci multi-account z lazy loadingiem ([fdbe375](https://github.com/MrCrystal2/aplaus/commit/fdbe375775dda0e141891f3802e4baf5bfee45ef)), closes [#30](https://github.com/MrCrystal2/aplaus/issues/30) [#31](https://github.com/MrCrystal2/aplaus/issues/31)
* **web:** pull-to-refresh z ruchem tresci, strzalka wstecz w bottom barze, Tabler Icons ([a9c5180](https://github.com/MrCrystal2/aplaus/commit/a9c5180a37e249ee9f38f96b172e2d58a2bed347))

# [1.5.0](https://github.com/CrystalPlatforms/aplaus/compare/v1.4.2...v1.5.0) (2026-10-23)


### Features

* **deploy:** API jako aplaus-api, glowna apka jako aplaus - finalna topologia ([6cfa3dd](https://github.com/CrystalPlatforms/aplaus/commit/6cfa3dd2ca1813bf45573a74cbc6be06ea30971b))

## [1.4.2](https://github.com/CrystalPlatforms/aplaus/compare/v1.4.1...v1.4.2) (2026-10-23)


### Bug Fixes

* **web:** usuniety _redirects - SPA fallback robi not_found_handling w konfigu assets ([a4071e6](https://github.com/CrystalPlatforms/aplaus/commit/a4071e6a7578d99aa1b0e06027b0ca585ed41152))

## [1.4.1](https://github.com/CrystalPlatforms/aplaus/compare/v1.4.0...v1.4.1) (2026-10-23)


### Bug Fixes

* **web:** deploy PWA jako assets-only Worker (wrangler deploy), cf-typegen dla web ([0098e7d](https://github.com/CrystalPlatforms/aplaus/commit/0098e7dfbf8ff80fb37320135c530095de725d6e))

# [1.4.0](https://github.com/CrystalPlatforms/aplaus/compare/v1.3.0...v1.4.0) (2026-10-23)


### Bug Fixes

* **deploy:** bootstrap pierwszego deployu w CI - tworzy Workera gdy jeszcze nie istnieje ([89452b3](https://github.com/CrystalPlatforms/aplaus/commit/89452b350d6d72c7851171d057b39a522533365c))
* **deploy:** canary dzieli ruch do 100%, bramka czyta kv:available, rollback po bootstrapie ([997579e](https://github.com/CrystalPlatforms/aplaus/commit/997579e9f979d00777a1e67d336c72c109e42275))


### Features

* **deploy:** API jako aplaus.workers.dev, web na CF Pages (aplaus-web), SPA fallback ([b17b8ca](https://github.com/CrystalPlatforms/aplaus/commit/b17b8cad818d20a500b8685c674eead2cb085f6e))

# [1.3.0](https://github.com/CrystalPlatforms/aplaus/compare/v1.2.0...v1.3.0) (2026-10-23)


### Features

* **deploy:** bramka zdrowia na darmowym workers.dev, KV namespace ids, ALLOWED_ORIGINS ([b4217e8](https://github.com/CrystalPlatforms/aplaus/commit/b4217e8847ca5ab40937977524882832e00a18d6))

# [1.2.0](https://github.com/CrystalPlatforms/aplaus/compare/v1.1.0...v1.2.0) (2026-10-23)


### Features

* ocena fullscreen na mobile, refresh w sidebarze (reload), top bar tylko na /timetable ([4c46443](https://github.com/CrystalPlatforms/aplaus/commit/4c4644353f31bafdfd67457b65ebb231cd48f17e))

# [1.1.0](https://github.com/CrystalPlatforms/aplaus/compare/v1.0.0...v1.1.0) (2026-10-21)


### Features

* redesign UI faza 6 + plan lekcji w 3 widokach ([#23](https://github.com/CrystalPlatforms/aplaus/issues/23) [#24](https://github.com/CrystalPlatforms/aplaus/issues/24)) ([0369af9](https://github.com/CrystalPlatforms/aplaus/commit/0369af964a1d10ebe03eed11ba983cc122c99718))

# 1.0.0 (2026-10-20)


### Bug Fixes

* dostępność UI — kontrast w obu motywach, WCAG 2.5.3, polskie etykiety loadera ([#14](https://github.com/CrystalPlatforms/aplaus/issues/14)) ([ff0e84f](https://github.com/CrystalPlatforms/aplaus/commit/ff0e84ff19652be00af2c592fb85ed46e77e86ce))


### Features

* Aplaus — reset repo, logowanie Librusa, oceny end-to-end ([#2](https://github.com/CrystalPlatforms/aplaus/issues/2) [#3](https://github.com/CrystalPlatforms/aplaus/issues/3) [#4](https://github.com/CrystalPlatforms/aplaus/issues/4)) ([d622490](https://github.com/CrystalPlatforms/aplaus/commit/d62249009df08679cbfe4597f55cc6d4d5ea1e7f))
* kokpit, ogłoszenia/uwagi/zebrania/szkoła, wiadomości end-to-end ([#8](https://github.com/CrystalPlatforms/aplaus/issues/8) [#9](https://github.com/CrystalPlatforms/aplaus/issues/9)) ([6b2b2b2](https://github.com/CrystalPlatforms/aplaus/commit/6b2b2b2638a73bb7cf1b545e6a1d1396b8d51164))
* lokalny serwer MCP (stdio) + fundament tokenów CRS-Theme na logowaniu ([#15](https://github.com/CrystalPlatforms/aplaus/issues/15) [#18](https://github.com/CrystalPlatforms/aplaus/issues/18)) ([831c566](https://github.com/CrystalPlatforms/aplaus/commit/831c5665f8c1a19b616439e3c855a4827306e014))
* offline + instalacja PWA, push 8 typów z cronem, motywy jasny/ciemny/system ([#12](https://github.com/CrystalPlatforms/aplaus/issues/12) [#13](https://github.com/CrystalPlatforms/aplaus/issues/13)) ([5365303](https://github.com/CrystalPlatforms/aplaus/commit/53653039d174c4902be4100a58df3ea4b97f2699))
* plan z zastępstwami, zadania, frekwencja, wiele kont ([#5](https://github.com/CrystalPlatforms/aplaus/issues/5) [#6](https://github.com/CrystalPlatforms/aplaus/issues/6) [#7](https://github.com/CrystalPlatforms/aplaus/issues/7)) ([a7ba818](https://github.com/CrystalPlatforms/aplaus/commit/a7ba818e60ec0d39e7a6216ea4c2464e9e033654))
* redesign UI fazy 2-3 — DetailOverlay, powłoka desktop+mobile ([#19](https://github.com/CrystalPlatforms/aplaus/issues/19) [#20](https://github.com/CrystalPlatforms/aplaus/issues/20)) ([1eda49a](https://github.com/CrystalPlatforms/aplaus/commit/1eda49ae8ee65b7a8fc261ada3a0b177b4ca9be9)), closes [#5895f7](https://github.com/CrystalPlatforms/aplaus/issues/5895f7)
* redesign UI fazy 4-5 — kokpit/plan/wiadomości, polish Fazy A ([#21](https://github.com/CrystalPlatforms/aplaus/issues/21) [#22](https://github.com/CrystalPlatforms/aplaus/issues/22)) ([26dba75](https://github.com/CrystalPlatforms/aplaus/commit/26dba753a7bfb5865b5dad343dd77d4cc37f1177)), closes [#167c51](https://github.com/CrystalPlatforms/aplaus/issues/167c51) [#167c51](https://github.com/CrystalPlatforms/aplaus/issues/167c51)
* wiadomości — odbiorcy, szkice, wysyłka, etykiety, grupy, kosz, podpisy ([#10](https://github.com/CrystalPlatforms/aplaus/issues/10) [#11](https://github.com/CrystalPlatforms/aplaus/issues/11)) ([446c53d](https://github.com/CrystalPlatforms/aplaus/commit/446c53d44586c7b256b7e59938af649bef63d54e))

# [1.14.0](https://github.com/auditmos/hono-on-cf/compare/v1.13.1...v1.14.0) (2026-10-05)


### Features

* **ci:** fail the build when docs name an undeclared package ([bb8b0cd](https://github.com/auditmos/hono-on-cf/commit/bb8b0cdc06866f5c435f0b3bfda8a0fed8b57ba8))

## [1.13.1](https://github.com/auditmos/hono-on-cf/compare/v1.13.0...v1.13.1) (2026-09-29)


### Bug Fixes

* **ci:** regenerate runtime types in the weekly deps bump ([0a0d2f0](https://github.com/auditmos/hono-on-cf/commit/0a0d2f0f2390727a863514086374a7d44e4110a3))

# [1.13.0](https://github.com/auditmos/hono-on-cf/compare/v1.12.0...v1.13.0) (2026-08-08)


### Features

* **template:** prompt for a custom domain and document the deploy pipeline ([0ab42eb](https://github.com/auditmos/hono-on-cf/commit/0ab42eb2b00c7793139f7f93beb2453bb33eacb8)), closes [#54](https://github.com/auditmos/hono-on-cf/issues/54)

# [1.12.0](https://github.com/auditmos/hono-on-cf/compare/v1.11.0...v1.12.0) (2026-08-08)


### Features

* **deploy:** ship a credential-guarded deploy pipeline ([cacdd5f](https://github.com/auditmos/hono-on-cf/commit/cacdd5f64e0b15ffdf1f684daf2a58d710abcffa)), closes [#53](https://github.com/auditmos/hono-on-cf/issues/53)

# [1.11.0](https://github.com/auditmos/hono-on-cf/compare/v1.10.0...v1.11.0) (2026-08-08)


### Features

* **ci:** run checks on bot pull requests ([7108cff](https://github.com/auditmos/hono-on-cf/commit/7108cfff978d58489f993138601969554c788281)), closes [#49](https://github.com/auditmos/hono-on-cf/issues/49)

# [1.10.0](https://github.com/auditmos/hono-on-cf/compare/v1.9.0...v1.10.0) (2026-08-07)


### Features

* **ci:** fail the build when generated runtime types go stale ([95f8bdb](https://github.com/auditmos/hono-on-cf/commit/95f8bdb7362208b104b10cf8faf6b8adcab6cdfd)), closes [#52](https://github.com/auditmos/hono-on-cf/issues/52)

# [1.9.0](https://github.com/auditmos/hono-on-cf/compare/v1.8.0...v1.9.0) (2026-08-07)


### Features

* **ci:** fail the build on documentation drift ([bec9c3a](https://github.com/auditmos/hono-on-cf/commit/bec9c3ac0b31f4a213626d107a78ebf5b555dca0)), closes [#50](https://github.com/auditmos/hono-on-cf/issues/50)

# [1.8.0](https://github.com/auditmos/hono-on-cf/compare/v1.7.2...v1.8.0) (2026-08-07)


### Features

* **data-service:** adopt current Worker platform defaults ([aa0473b](https://github.com/auditmos/hono-on-cf/commit/aa0473b50ece071330425e02274bd9814de3cf8a)), closes [#48](https://github.com/auditmos/hono-on-cf/issues/48)

## [1.7.2](https://github.com/auditmos/hono-on-cf/compare/v1.7.1...v1.7.2) (2026-08-07)

## [1.7.1](https://github.com/auditmos/hono-on-cf/compare/v1.7.0...v1.7.1) (2026-07-22)


### Bug Fixes

* **data-ops:** set explicit rootDir for tsc-alias 1.9 ([dca3f42](https://github.com/auditmos/hono-on-cf/commit/dca3f428902db7234d892661f2088d64dec6f399))

# [1.7.0](https://github.com/auditmos/hono-on-cf/compare/v1.6.0...v1.7.0) (2026-05-24)


### Features

* **data-service:** set Retry-After on rate-limited 429s ([#31](https://github.com/auditmos/hono-on-cf/issues/31)) ([5805da9](https://github.com/auditmos/hono-on-cf/commit/5805da9f91d0eea5fc295f35804e1885cf28166a))

# [1.6.0](https://github.com/auditmos/hono-on-cf/compare/v1.5.11...v1.6.0) (2026-05-24)


### Features

* **data-ops:** wire auth_user ↔ auth_session relations and pass schema to initDatabase ([3ce5992](https://github.com/auditmos/hono-on-cf/commit/3ce599205b8b9f1d9dbb776b5aca7b8fd2ecb494)), closes [#30](https://github.com/auditmos/hono-on-cf/issues/30)

## [1.5.11](https://github.com/auditmos/hono-on-cf/compare/v1.5.10...v1.5.11) (2026-05-24)

## [1.5.10](https://github.com/auditmos/hono-on-cf/compare/v1.5.9...v1.5.10) (2026-05-24)


### Bug Fixes

* **data-service:** fail fast when ALLOWED_ORIGINS missing in non-dev ([7d3faa0](https://github.com/auditmos/hono-on-cf/commit/7d3faa041fab729b4cc70d6ceda3468fe7f2ab81)), closes [#26](https://github.com/auditmos/hono-on-cf/issues/26)

## [1.5.9](https://github.com/auditmos/hono-on-cf/compare/v1.5.8...v1.5.9) (2026-05-24)


### Bug Fixes

* **data-ops:** log structured JSON when database readiness probe fails ([#25](https://github.com/auditmos/hono-on-cf/issues/25)) ([5fb8761](https://github.com/auditmos/hono-on-cf/commit/5fb8761adf85ef76d8192418f00c7688f8dd4148))

## [1.5.8](https://github.com/auditmos/hono-on-cf/compare/v1.5.7...v1.5.8) (2026-05-24)


### Bug Fixes

* **data-service:** drop unwired example scaffolding ([#24](https://github.com/auditmos/hono-on-cf/issues/24)) ([4690762](https://github.com/auditmos/hono-on-cf/commit/469076284f0081a47339f754a66eb6334a4ce161))

## [1.5.7](https://github.com/auditmos/hono-on-cf/compare/v1.5.6...v1.5.7) (2026-05-24)


### Bug Fixes

* **data-ops:** URL-encode DB credentials in connection strings ([#23](https://github.com/auditmos/hono-on-cf/issues/23)) ([25c4dc1](https://github.com/auditmos/hono-on-cf/commit/25c4dc104cc1bc7e12dbbb7acdd677e47a3a080e))

## [1.5.6](https://github.com/auditmos/hono-on-cf/compare/v1.5.5...v1.5.6) (2026-05-24)


### Bug Fixes

* **data-service:** use Cloudflare RateLimit binding ([#22](https://github.com/auditmos/hono-on-cf/issues/22)) ([b499ed7](https://github.com/auditmos/hono-on-cf/commit/b499ed71b9ae5e8bed4b8452614a0f3f0ad9792c))

## [1.5.5](https://github.com/auditmos/hono-on-cf/compare/v1.5.4...v1.5.5) (2026-05-05)

## [1.5.4](https://github.com/auditmos/hono-on-cf/compare/v1.5.3...v1.5.4) (2026-04-01)


### Bug Fixes

* add Bindings type to auth-handlers Hono instance and use numeric separator in health-handlers ([b546691](https://github.com/auditmos/hono-on-cf/commit/b5466917425127dccf877aa749867a395f8c14d2))

## [1.5.3](https://github.com/auditmos/hono-on-cf/compare/v1.5.2...v1.5.3) (2026-04-01)


### Bug Fixes

* add missing .defaultNow() on auth_session and auth_account updatedAt ([ce81a3c](https://github.com/auditmos/hono-on-cf/commit/ce81a3c56ef330d122328bf244a8a2e2cdd672dc))

## [1.5.2](https://github.com/auditmos/hono-on-cf/compare/v1.5.1...v1.5.2) (2026-04-01)


### Bug Fixes

* correct hardcoded service name in readiness endpoint ([af7a8e9](https://github.com/auditmos/hono-on-cf/commit/af7a8e9b3f3606ac2c73151f8d3c356b478f1e13))

## [1.5.1](https://github.com/auditmos/hono-on-cf/compare/v1.5.0...v1.5.1) (2026-03-18)


### Bug Fixes

* **data-ops:** cap session expiresIn at 400 days to satisfy RFC 6265 cookie limit ([daac505](https://github.com/auditmos/hono-on-cf/commit/daac50508c73a1896aa3eb4db9071642584e243b))

# [1.5.0](https://github.com/auditmos/hono-on-cf/compare/v1.4.0...v1.5.0) (2026-03-18)


### Features

* **data-ops:** sign-out delegation + session no-expiry (closes [#7](https://github.com/auditmos/hono-on-cf/issues/7)) ([5c6e19e](https://github.com/auditmos/hono-on-cf/commit/5c6e19eef4e922c5b5adbc90867bd0d9e77289be))

# [1.4.0](https://github.com/auditmos/hono-on-cf/compare/v1.3.0...v1.4.0) (2026-03-18)


### Features

* **data-service:** rate limit /api/auth/* at 20 req/min per IP ([e8d5cf2](https://github.com/auditmos/hono-on-cf/commit/e8d5cf2f89d3c7eee59a635ca3ba34a52b82add8)), closes [#6](https://github.com/auditmos/hono-on-cf/issues/6)

# [1.3.0](https://github.com/auditmos/hono-on-cf/compare/v1.2.0...v1.3.0) (2026-03-18)


### Features

* **data-service:** protect GET /:id + add client handler tests ([7b98c52](https://github.com/auditmos/hono-on-cf/commit/7b98c526ae788e1a26321434cb0b953c5edaa1b9))

# [1.2.0](https://github.com/auditmos/hono-on-cf/compare/v1.1.0...v1.2.0) (2026-03-18)


### Bug Fixes

* biome formatting + use pnpm exec in hook ([c3bab50](https://github.com/auditmos/hono-on-cf/commit/c3bab50489d0f9d2c26443dcc064e07c7f6dbea8))


### Features

* **data-service:** add requireAuth middleware, remove static API_TOKEN auth ([f1a9d8b](https://github.com/auditmos/hono-on-cf/commit/f1a9d8b00b4ab85c199d76c4a753df3bf7bee08d)), closes [#4](https://github.com/auditmos/hono-on-cf/issues/4)
* **data-service:** bootstrap auth + mount auth route handler ([d8a664c](https://github.com/auditmos/hono-on-cf/commit/d8a664c8e39f9b463957894910894f43cc6c2971)), closes [#3](https://github.com/auditmos/hono-on-cf/issues/3)

# [1.1.0](https://github.com/auditmos/hono-on-cf/compare/v1.0.0...v1.1.0) (2026-03-17)


### Features

* **data-ops:** add bearer plugin + setAuth singleton guard ([139dc59](https://github.com/auditmos/hono-on-cf/commit/139dc5977eefc752a2adafeb869287084be0c899)), closes [#2](https://github.com/auditmos/hono-on-cf/issues/2)

# 1.0.0 (2026-03-17)


### Features

* convert to API-only monorepo template ([8e245b0](https://github.com/auditmos/hono-on-cf/commit/8e245b060a14eb845b11b6e4674f2b458976e312))
