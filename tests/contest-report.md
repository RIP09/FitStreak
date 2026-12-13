# FitStreak contest-copy test report

Run: 2026-12-13T06:30:44.399Z
Result: **164 passed, 0 failed** (164 checks)

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 1 | loads with no console errors | pass | [] |
| 2 | fresh log: total is 0 min | pass | 0 min |
| 3 | fresh log: 0 / 7 active days | pass | 0 / 7 |
| 4 | fresh log: goal reads 0 / 300 min | pass | 0 / 300 min |
| 5 | fresh log: no saved rows | pass | 0 |
| 6 | fresh log: empty state explains itself | pass |  |
| 7 | fresh log: empty state offers the demo button | pass |  |
| 8 | fresh log: demo banner is hidden | pass |  |
| 9 | fresh log: asks for a first session | pass |  directions_run No activity logged yet. Log your first session today! Log now flag You're 300 minutes short of this week's goal.  |
| 10 | real entry: total is 30 min | pass | 30 min |
| 11 | real entry: 1 / 7 active days | pass | 1 / 7 |
| 12 | real entry: goal reads 30 / 300 min | pass | 30 / 300 min |
| 13 | real entry: ring at 10% | pass | 10% |
| 14 | real entry: one saved row | pass | 1 |
| 15 | real entry: shortfall alert recomputed | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 16 | real entry: inactivity alert cleared | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 17 | real entry: still no demo banner | pass |  |
| 18 | real entry survives a reload | pass | 30 min |
| 19 | deleting the last entry restores the empty state | pass |  |
| 20 | deleting the last entry zeroes the total | pass | 0 min |
| 21 | demo load: physical total is 180 min | pass | 180 min |
| 22 | demo load: physical active days is 4 / 7 | pass | 4 / 7 |
| 23 | demo load: goal reads 180 / 300 min | pass | 180 / 300 min |
| 24 | demo load: goal ring at 60% | pass | 60% |
| 25 | demo load: inactivity alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 26 | demo load: shortfall alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 27 | demo load: history shows all 6 records including esports | pass | 6 |
| 28 | demo load: banner names the demo and offers a clear | pass |  |
| 29 | esports row is labelled tracked | pass |  |
| 30 | chart lists 5 physical activities | pass | 7 |
| 31 | chart has a tracked-not-counted section | pass |  |
| 32 | chart shows esports 30 min outside the total | pass |  |
| 33 | esports panel says tracked, not counted | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on thei |
| 34 | esports panel shows the week total | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks  |
| 35 | esports panel names the top title | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 36 | esports panel states the physical/esports split | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 37 | esports button opens the log preset to Esports | pass |  |
| 38 | esports note appears in the dialog | pass |  |
| 39 | esports entry does not change total minutes | pass | 180 min -> 180 min |
| 40 | esports entry does not change active days | pass | 4 / 7 -> 4 / 7 |
| 41 | esports entry does not change goal progress | pass | 180 / 300 min/60% -> 180 / 300 min/60% |
| 42 | esports entry does not change either alert | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 43 | esports entry is still recorded in history | pass | 7 |
| 44 | tracked total now includes 90 more minutes | pass |  |
| 45 | esports panel picks up the new session | pass |  |
| 46 | trend and best day unchanged by esports | pass | 65 min |
| 47 | physical entry raises the total to 200 | pass | 200 min |
| 48 | physical entry raises active days to 5 | pass | 5 / 7 |
| 49 | physical entry changes the shortfall alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 50 | physical entry clears the inactivity alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 51 | state persists after reload | pass | 200 min / 8 |
| 52 | deleting both restores 180 min | pass | 180 min |
| 53 | edit recalculates the total | pass | 195 min |
| 54 | edit keeps the record count | pass | 6 |
| 55 | search narrows the history | pass | 1 |
| 56 | clear filters restores all rows | pass | 6 |
| 57 | demo banner clears the sample week | pass | 0 min |
| 58 | cleared log is empty again | pass |  |
| 59 | ?demo=1 loads the sample week from a link | pass | 180 min |
| 60 | ?demo=1 cleans the URL | pass |  |
| 61 | logo links to the homepage | pass |  |
| 62 | menu button exists | pass |  |
| 63 | menu opens with every section | pass | 9 |
| 64 | menu marks the current page | pass |  |
| 65 | menu carries the data actions | pass |  |
| 66 | menu closes on a second click | pass |  |
| 67 | homepage loads clean | pass | [] |
| 68 | homepage explains how esports works | pass |  |
| 69 | homepage offers demo and fresh starts | pass |  |
| 70 | homepage demo button opens the dashboard with the sample week | pass | 180 min |
| 71 | homepage fresh button opens an empty log | pass | 0 min |
| 72 | ?reset=1 empties the log | pass | 0 min |
| 73 | mobile loads with no console errors | pass | [] |
| 74 | mobile starts empty too | pass | 0 min |
| 75 | mobile empty state offers the demo | pass |  |
| 76 | mobile demo load: 180 min | pass | 180 min |
| 77 | mobile demo load: 4 / 7 days | pass | 4 / 7 |
| 78 | mobile demo load: 180 / 300 min | pass | 180 / 300 min |
| 79 | mobile: exact inactivity alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 80 | mobile: exact 120-minute shortfall alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 81 | mobile: esports card explains the rule | pass |  |
| 82 | mobile: esports card counts the session | pass |  |
| 83 | mobile esports button presets the category | pass |  |
| 84 | mobile: esports entry leaves total unchanged | pass | 180 min |
| 85 | mobile: esports entry leaves active days unchanged | pass | 4 / 7 |
| 86 | mobile: esports entry leaves alerts unchanged | pass |  |
| 87 | mobile: esports entry is visible in history | pass |  |
| 88 | mobile edit opens with the record loaded | pass | 45 |
| 89 | mobile: editing the esports row leaves the physical total at 180 | pass | 180 min |
| 90 | mobile: editing a physical row recalculates the total | pass | 195 min |
| 91 | mobile delete removes the row without an error | pass | 7 -> 6 |
| 92 | mobile delete raised no console error | pass | [] |
| 93 | mobile custom category reveals a title field | pass |  |
| 94 | mobile custom entry is saved | pass |  |
| 95 | mobile: no horizontal overflow | pass | 0 |
| 96 | fresh phone: total is 0 min | pass | 0 min |
| 97 | fresh phone: 0 / 7 active days | pass | 0 / 7 |
| 98 | fresh phone: goal is 0 / 300 min | pass | 0 / 300 min |
| 99 | fresh phone: demo banner hidden | pass |  |
| 100 | esports-directory/EsportsDirectory.html at 1440px loads clean | pass | [] |
| 101 | esports-directory/EsportsDirectory.html at 1440px has no overflow | pass | 0 |
| 102 | esports-directory/EsportsDirectory.html at 1440px has the section menu | pass |  |
| 103 | esports-directory/EsportsDirectory.html at 1440px logo links home | pass |  |
| 104 | esports-directory/EsportsDirectory.html at 390px loads clean | pass | [] |
| 105 | esports-directory/EsportsDirectory.html at 390px has no overflow | pass | 0 |
| 106 | esports-directory/EsportsDirectory.html at 390px has the section menu | pass |  |
| 107 | esports-directory/EsportsDirectory.html at 390px logo links home | pass |  |
| 108 | global-discovery/TraditionalGlobalDiscovery.html at 1440px loads clean | pass | [] |
| 109 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has no overflow | pass | 0 |
| 110 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has the section menu | pass |  |
| 111 | global-discovery/TraditionalGlobalDiscovery.html at 1440px logo links home | pass |  |
| 112 | global-discovery/TraditionalGlobalDiscovery.html at 390px loads clean | pass | [] |
| 113 | global-discovery/TraditionalGlobalDiscovery.html at 390px has no overflow | pass | 0 |
| 114 | global-discovery/TraditionalGlobalDiscovery.html at 390px has the section menu | pass |  |
| 115 | global-discovery/TraditionalGlobalDiscovery.html at 390px logo links home | pass |  |
| 116 | sports-customization/SportsCustomizationDashboard.html at 1440px loads clean | pass | [] |
| 117 | sports-customization/SportsCustomizationDashboard.html at 1440px has no overflow | pass | 0 |
| 118 | sports-customization/SportsCustomizationDashboard.html at 1440px has the section menu | pass |  |
| 119 | sports-customization/SportsCustomizationDashboard.html at 1440px logo links home | pass |  |
| 120 | sports-customization/SportsCustomizationDashboard.html at 390px loads clean | pass | [] |
| 121 | sports-customization/SportsCustomizationDashboard.html at 390px has no overflow | pass | 0 |
| 122 | sports-customization/SportsCustomizationDashboard.html at 390px has the section menu | pass |  |
| 123 | sports-customization/SportsCustomizationDashboard.html at 390px logo links home | pass |  |
| 124 | onboarding-tutorial/OnboardingTutorial.html at 1440px loads clean | pass | [] |
| 125 | onboarding-tutorial/OnboardingTutorial.html at 1440px has no overflow | pass | 0 |
| 126 | onboarding-tutorial/OnboardingTutorial.html at 1440px has the section menu | pass |  |
| 127 | onboarding-tutorial/OnboardingTutorial.html at 1440px logo links home | pass |  |
| 128 | onboarding-tutorial/OnboardingTutorial.html at 390px loads clean | pass | [] |
| 129 | onboarding-tutorial/OnboardingTutorial.html at 390px has no overflow | pass | 0 |
| 130 | onboarding-tutorial/OnboardingTutorial.html at 390px has the section menu | pass |  |
| 131 | onboarding-tutorial/OnboardingTutorial.html at 390px logo links home | pass |  |
| 132 | legal-terms/TermsOfService.html at 1440px loads clean | pass | [] |
| 133 | legal-terms/TermsOfService.html at 1440px has no overflow | pass | 0 |
| 134 | legal-terms/TermsOfService.html at 1440px has the section menu | pass |  |
| 135 | legal-terms/TermsOfService.html at 1440px logo links home | pass |  |
| 136 | legal-terms/TermsOfService.html at 390px loads clean | pass | [] |
| 137 | legal-terms/TermsOfService.html at 390px has no overflow | pass | 0 |
| 138 | legal-terms/TermsOfService.html at 390px has the section menu | pass |  |
| 139 | legal-terms/TermsOfService.html at 390px logo links home | pass |  |
| 140 | legal-privacy/PrivacyPolicy.html at 1440px loads clean | pass | [] |
| 141 | legal-privacy/PrivacyPolicy.html at 1440px has no overflow | pass | 0 |
| 142 | legal-privacy/PrivacyPolicy.html at 1440px has the section menu | pass |  |
| 143 | legal-privacy/PrivacyPolicy.html at 1440px logo links home | pass |  |
| 144 | legal-privacy/PrivacyPolicy.html at 390px loads clean | pass | [] |
| 145 | legal-privacy/PrivacyPolicy.html at 390px has no overflow | pass | 0 |
| 146 | legal-privacy/PrivacyPolicy.html at 390px has the section menu | pass |  |
| 147 | legal-privacy/PrivacyPolicy.html at 390px logo links home | pass |  |
| 148 | legal-ip/IntellectualProperty.html at 1440px loads clean | pass | [] |
| 149 | legal-ip/IntellectualProperty.html at 1440px has no overflow | pass | 0 |
| 150 | legal-ip/IntellectualProperty.html at 1440px has the section menu | pass |  |
| 151 | legal-ip/IntellectualProperty.html at 1440px logo links home | pass |  |
| 152 | legal-ip/IntellectualProperty.html at 390px loads clean | pass | [] |
| 153 | legal-ip/IntellectualProperty.html at 390px has no overflow | pass | 0 |
| 154 | legal-ip/IntellectualProperty.html at 390px has the section menu | pass |  |
| 155 | legal-ip/IntellectualProperty.html at 390px logo links home | pass |  |
| 156 | legal-disclaimers/Disclaimers.html at 1440px loads clean | pass | [] |
| 157 | legal-disclaimers/Disclaimers.html at 1440px has no overflow | pass | 0 |
| 158 | legal-disclaimers/Disclaimers.html at 1440px has the section menu | pass |  |
| 159 | legal-disclaimers/Disclaimers.html at 1440px logo links home | pass |  |
| 160 | legal-disclaimers/Disclaimers.html at 390px loads clean | pass | [] |
| 161 | legal-disclaimers/Disclaimers.html at 390px has no overflow | pass | 0 |
| 162 | legal-disclaimers/Disclaimers.html at 390px has the section menu | pass |  |
| 163 | legal-disclaimers/Disclaimers.html at 390px logo links home | pass |  |
| 164 | no dead links to removed admin or pricing screens | pass |  |
