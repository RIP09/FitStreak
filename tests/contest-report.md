# FitStreak contest-copy test report

Run: 2026-12-13T06:00:33.588Z
Result: **68 passed, 0 failed** (68 checks)

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 1 | loads with no console errors | pass | [] |
| 2 | physical total is 180 min | pass | 180 min |
| 3 | physical active days is 4 / 7 | pass | 4 / 7 |
| 4 | goal reads 180 / 300 min | pass | 180 / 300 min |
| 5 | goal ring at 60% | pass | 60% |
| 6 | inactivity alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 7 | shortfall alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 8 | history shows all 6 records including esports | pass | 6 |
| 9 | esports row is labelled tracked | pass |  |
| 10 | chart lists 5 physical activities | pass | 7 |
| 11 | chart has a tracked-not-counted section | pass |  |
| 12 | chart shows esports 30 min outside the total | pass |  |
| 13 | esports entry does not change total minutes | pass | 180 min -> 180 min |
| 14 | esports entry does not change active days | pass | 4 / 7 -> 4 / 7 |
| 15 | esports entry does not change goal progress | pass | 180 / 300 min/60% -> 180 / 300 min/60% |
| 16 | esports entry does not change either alert | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 17 | esports entry is still recorded in history | pass | 7 |
| 18 | tracked total now includes 90 more minutes | pass |  |
| 19 | trend and best day unchanged by esports | pass | 65 min |
| 20 | physical entry raises the total to 200 | pass | 200 min |
| 21 | physical entry raises active days to 5 | pass | 5 / 7 |
| 22 | physical entry changes the shortfall alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 23 | physical entry clears the inactivity alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 24 | state persists after reload | pass | 200 min / 8 |
| 25 | deleting both restores 180 min | pass | 180 min |
| 26 | mobile loads with no console errors | pass | [] |
| 27 | mobile: esports entry leaves total unchanged | pass | 180 min |
| 28 | mobile: esports entry leaves active days unchanged | pass | 4 / 7 |
| 29 | mobile: esports entry leaves alerts unchanged | pass |  |
| 30 | fresh phone: total is 180 min | pass | 180 min |
| 31 | fresh phone: active days is 4 / 7 | pass | 4 / 7 |
| 32 | fresh phone: goal is 180 / 300 min | pass | 180 / 300 min |
| 33 | fresh phone: exact inactivity alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 34 | fresh phone: exact 120-minute shortfall alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 35 | mobile: no horizontal overflow | pass | 0 |
| 36 | esports-directory/EsportsDirectory.html at 1440px loads clean | pass | [] |
| 37 | esports-directory/EsportsDirectory.html at 1440px has no overflow | pass | 0 |
| 38 | esports-directory/EsportsDirectory.html at 390px loads clean | pass | [] |
| 39 | esports-directory/EsportsDirectory.html at 390px has no overflow | pass | 0 |
| 40 | global-discovery/TraditionalGlobalDiscovery.html at 1440px loads clean | pass | [] |
| 41 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has no overflow | pass | 0 |
| 42 | global-discovery/TraditionalGlobalDiscovery.html at 390px loads clean | pass | [] |
| 43 | global-discovery/TraditionalGlobalDiscovery.html at 390px has no overflow | pass | 0 |
| 44 | sports-customization/SportsCustomizationDashboard.html at 1440px loads clean | pass | [] |
| 45 | sports-customization/SportsCustomizationDashboard.html at 1440px has no overflow | pass | 0 |
| 46 | sports-customization/SportsCustomizationDashboard.html at 390px loads clean | pass | [] |
| 47 | sports-customization/SportsCustomizationDashboard.html at 390px has no overflow | pass | 0 |
| 48 | onboarding-tutorial/OnboardingTutorial.html at 1440px loads clean | pass | [] |
| 49 | onboarding-tutorial/OnboardingTutorial.html at 1440px has no overflow | pass | 0 |
| 50 | onboarding-tutorial/OnboardingTutorial.html at 390px loads clean | pass | [] |
| 51 | onboarding-tutorial/OnboardingTutorial.html at 390px has no overflow | pass | 0 |
| 52 | legal-terms/TermsOfService.html at 1440px loads clean | pass | [] |
| 53 | legal-terms/TermsOfService.html at 1440px has no overflow | pass | 0 |
| 54 | legal-terms/TermsOfService.html at 390px loads clean | pass | [] |
| 55 | legal-terms/TermsOfService.html at 390px has no overflow | pass | 0 |
| 56 | legal-privacy/PrivacyPolicy.html at 1440px loads clean | pass | [] |
| 57 | legal-privacy/PrivacyPolicy.html at 1440px has no overflow | pass | 0 |
| 58 | legal-privacy/PrivacyPolicy.html at 390px loads clean | pass | [] |
| 59 | legal-privacy/PrivacyPolicy.html at 390px has no overflow | pass | 0 |
| 60 | legal-ip/IntellectualProperty.html at 1440px loads clean | pass | [] |
| 61 | legal-ip/IntellectualProperty.html at 1440px has no overflow | pass | 0 |
| 62 | legal-ip/IntellectualProperty.html at 390px loads clean | pass | [] |
| 63 | legal-ip/IntellectualProperty.html at 390px has no overflow | pass | 0 |
| 64 | legal-disclaimers/Disclaimers.html at 1440px loads clean | pass | [] |
| 65 | legal-disclaimers/Disclaimers.html at 1440px has no overflow | pass | 0 |
| 66 | legal-disclaimers/Disclaimers.html at 390px loads clean | pass | [] |
| 67 | legal-disclaimers/Disclaimers.html at 390px has no overflow | pass | 0 |
| 68 | no dead links to removed admin or pricing screens | pass |  |
