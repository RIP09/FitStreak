# FitStreak contest-copy test report

Run: 2026-12-13T06:36:43.655Z
Result: **202 passed, 0 failed** (202 checks)

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 1 | loads with no console errors | pass | [] |
| 2 | first run shows the welcome sheet | pass |  |
| 3 | welcome starts the guided tour | pass |  |
| 4 | tour has a step counter | pass |  |
| 5 | tour advances | pass |  |
| 6 | tour can be skipped | pass |  |
| 7 | welcome is marked as seen | pass |  |
| 8 | fresh log: total is 0 min | pass | 0 min |
| 9 | fresh log: 0 / 7 active days | pass | 0 / 7 |
| 10 | fresh log: goal reads 0 / 300 min | pass | 0 / 300 min |
| 11 | fresh log: no saved rows | pass | 0 |
| 12 | fresh log: empty state explains itself | pass |  |
| 13 | fresh log: empty state offers the demo button | pass |  |
| 14 | fresh log: demo banner is hidden | pass |  |
| 15 | fresh log: asks for a first session | pass |  directions_run No activity logged yet. Log your first session today! Log now flag You're 300 minutes short of this week's goal.  |
| 16 | real entry: total is 30 min | pass | 30 min |
| 17 | real entry: 1 / 7 active days | pass | 1 / 7 |
| 18 | real entry: goal reads 30 / 300 min | pass | 30 / 300 min |
| 19 | real entry: ring at 10% | pass | 10% |
| 20 | real entry: one saved row | pass | 1 |
| 21 | real entry: shortfall alert recomputed | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 22 | real entry: inactivity alert cleared | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 23 | real entry: still no demo banner | pass |  |
| 24 | real entry survives a reload | pass | 30 min |
| 25 | deleting the last entry restores the empty state | pass |  |
| 26 | deleting the last entry zeroes the total | pass | 0 min |
| 27 | demo load: physical total is 180 min | pass | 180 min |
| 28 | demo load: physical active days is 4 / 7 | pass | 4 / 7 |
| 29 | demo load: goal reads 180 / 300 min | pass | 180 / 300 min |
| 30 | demo load: goal ring at 60% | pass | 60% |
| 31 | demo load: inactivity alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 32 | demo load: shortfall alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 33 | demo load: history shows all 6 records including esports | pass | 6 |
| 34 | demo load: banner names the demo and offers a clear | pass |  |
| 35 | esports row is labelled tracked | pass |  |
| 36 | chart lists 5 physical activities | pass | 7 |
| 37 | chart has a tracked-not-counted section | pass |  |
| 38 | chart shows esports 30 min outside the total | pass |  |
| 39 | esports panel says tracked, not counted | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on thei |
| 40 | esports panel shows the week total | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks  |
| 41 | esports panel names the top title | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 42 | esports panel states the physical/esports split | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 43 | esports button opens the log preset to Esports | pass |  |
| 44 | esports note appears in the dialog | pass |  |
| 45 | esports entry does not change total minutes | pass | 180 min -> 180 min |
| 46 | esports entry does not change active days | pass | 4 / 7 -> 4 / 7 |
| 47 | esports entry does not change goal progress | pass | 180 / 300 min/60% -> 180 / 300 min/60% |
| 48 | esports entry does not change either alert | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 49 | esports entry is still recorded in history | pass | 7 |
| 50 | tracked total now includes 90 more minutes | pass |  |
| 51 | esports panel picks up the new session | pass |  |
| 52 | trend and best day unchanged by esports | pass | 65 min |
| 53 | physical entry raises the total to 200 | pass | 200 min |
| 54 | physical entry raises active days to 5 | pass | 5 / 7 |
| 55 | physical entry changes the shortfall alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 56 | physical entry clears the inactivity alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 57 | state persists after reload | pass | 200 min / 8 |
| 58 | deleting both restores 180 min | pass | 180 min |
| 59 | edit recalculates the total | pass | 195 min |
| 60 | edit keeps the record count | pass | 6 |
| 61 | search narrows the history | pass | 1 |
| 62 | clear filters restores all rows | pass | 6 |
| 63 | demo banner clears the sample week | pass | 0 min |
| 64 | cleared log is empty again | pass |  |
| 65 | ?demo=1 loads the sample week from a link | pass | 180 min |
| 66 | ?demo=1 cleans the URL | pass |  |
| 67 | logo links to the homepage | pass |  |
| 68 | menu button exists | pass |  |
| 69 | menu opens with every section | pass | 13 |
| 70 | menu carries the admin console | pass |  |
| 71 | menu marks the current page | pass |  |
| 72 | menu carries the data actions | pass |  |
| 73 | menu closes on a second click | pass |  |
| 74 | homepage loads clean | pass | [] |
| 75 | homepage explains how esports works | pass |  |
| 76 | homepage offers demo and fresh starts | pass |  |
| 77 | homepage demo button opens the dashboard with the sample week | pass | 180 min |
| 78 | homepage fresh button opens an empty log | pass | 0 min |
| 79 | ?reset=1 empties the log | pass | 0 min |
| 80 | mobile loads with no console errors | pass | [] |
| 81 | mobile starts empty too | pass | 0 min |
| 82 | mobile empty state offers the demo | pass |  |
| 83 | mobile demo load: 180 min | pass | 180 min |
| 84 | mobile demo load: 4 / 7 days | pass | 4 / 7 |
| 85 | mobile demo load: 180 / 300 min | pass | 180 / 300 min |
| 86 | mobile: exact inactivity alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 87 | mobile: exact 120-minute shortfall alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 88 | mobile: esports card explains the rule | pass |  |
| 89 | mobile: esports card counts the session | pass |  |
| 90 | mobile esports button presets the category | pass |  |
| 91 | mobile: esports entry leaves total unchanged | pass | 180 min |
| 92 | mobile: esports entry leaves active days unchanged | pass | 4 / 7 |
| 93 | mobile: esports entry leaves alerts unchanged | pass |  |
| 94 | mobile: esports entry is visible in history | pass |  |
| 95 | mobile edit opens with the record loaded | pass | 45 |
| 96 | mobile: editing the esports row leaves the physical total at 180 | pass | 180 min |
| 97 | mobile: editing a physical row recalculates the total | pass | 195 min |
| 98 | mobile delete removes the row without an error | pass | 7 -> 6 |
| 99 | mobile delete raised no console error | pass | [] |
| 100 | mobile custom category reveals a title field | pass |  |
| 101 | mobile custom entry is saved | pass |  |
| 102 | mobile: no horizontal overflow | pass | 0 |
| 103 | fresh phone: total is 0 min | pass | 0 min |
| 104 | fresh phone: 0 / 7 active days | pass | 0 / 7 |
| 105 | fresh phone: goal is 0 / 300 min | pass | 0 / 300 min |
| 106 | fresh phone: demo banner hidden | pass |  |
| 107 | easy mode switches on | pass |  |
| 108 | easy mode shows a plain summary | pass |  |
| 109 | easy summary states the real numbers | pass |  |
| 110 | language switch marks the page Hindi | pass |  |
| 111 | language switch translates the alert | pass | 
          
            
              directions_run
              3 दिन से कोई गतिविधि दर्ज नहीं है। चलिए शुरू करें!
  |
| 112 | language switch translates the menu | pass |  |
| 113 | easy mode switches off again | pass |  |
| 114 | coach plan offers sessions | pass | 3 |
| 115 | logging a planned session changes the total | pass | 180 min -> 240 min |
| 116 | automation panel lists live states | pass |  |
| 117 | weekly report is generated | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes |
| 118 | weekly report keeps esports separate | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes: 240 of 300 (80%)
Active days: 5 of 7
Streak: 1 day(s)
Best day: 65 min on 2026-12-08
Average energy after sessions: 4. |
| 119 | admin console loads clean | pass | [] |
| 120 | admin console shows dataset stats | pass |  |
| 121 | admin console has every workflow tab | pass | 6 |
| 122 | admin health checks ran | pass |  |
| 123 | admin records tab lists the dataset | pass | 7 |
| 124 | admin can change the weekly goal | pass | 420 |
| 125 | admin import previews before writing | pass |  |
| 126 | admin audit log records the goal change | pass |  |
| 127 | admin can reload the demo week | pass |  |
| 128 | admin console has no horizontal overflow | pass | 0 |
| 129 | esports-directory/EsportsDirectory.html at 1440px loads clean | pass | [] |
| 130 | esports-directory/EsportsDirectory.html at 1440px has no overflow | pass | 0 |
| 131 | esports-directory/EsportsDirectory.html at 1440px has the section menu | pass |  |
| 132 | esports-directory/EsportsDirectory.html at 1440px logo links home | pass |  |
| 133 | esports-directory/EsportsDirectory.html at 390px loads clean | pass | [] |
| 134 | esports-directory/EsportsDirectory.html at 390px has no overflow | pass | 0 |
| 135 | esports-directory/EsportsDirectory.html at 390px has the section menu | pass |  |
| 136 | esports-directory/EsportsDirectory.html at 390px logo links home | pass |  |
| 137 | global-discovery/TraditionalGlobalDiscovery.html at 1440px loads clean | pass | [] |
| 138 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has no overflow | pass | 0 |
| 139 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has the section menu | pass |  |
| 140 | global-discovery/TraditionalGlobalDiscovery.html at 1440px logo links home | pass |  |
| 141 | global-discovery/TraditionalGlobalDiscovery.html at 390px loads clean | pass | [] |
| 142 | global-discovery/TraditionalGlobalDiscovery.html at 390px has no overflow | pass | 0 |
| 143 | global-discovery/TraditionalGlobalDiscovery.html at 390px has the section menu | pass |  |
| 144 | global-discovery/TraditionalGlobalDiscovery.html at 390px logo links home | pass |  |
| 145 | sports-customization/SportsCustomizationDashboard.html at 1440px loads clean | pass | [] |
| 146 | sports-customization/SportsCustomizationDashboard.html at 1440px has no overflow | pass | 0 |
| 147 | sports-customization/SportsCustomizationDashboard.html at 1440px has the section menu | pass |  |
| 148 | sports-customization/SportsCustomizationDashboard.html at 1440px logo links home | pass |  |
| 149 | sports-customization/SportsCustomizationDashboard.html at 390px loads clean | pass | [] |
| 150 | sports-customization/SportsCustomizationDashboard.html at 390px has no overflow | pass | 0 |
| 151 | sports-customization/SportsCustomizationDashboard.html at 390px has the section menu | pass |  |
| 152 | sports-customization/SportsCustomizationDashboard.html at 390px logo links home | pass |  |
| 153 | onboarding-tutorial/OnboardingTutorial.html at 1440px loads clean | pass | [] |
| 154 | onboarding-tutorial/OnboardingTutorial.html at 1440px has no overflow | pass | 0 |
| 155 | onboarding-tutorial/OnboardingTutorial.html at 1440px has the section menu | pass |  |
| 156 | onboarding-tutorial/OnboardingTutorial.html at 1440px logo links home | pass |  |
| 157 | onboarding-tutorial/OnboardingTutorial.html at 390px loads clean | pass | [] |
| 158 | onboarding-tutorial/OnboardingTutorial.html at 390px has no overflow | pass | 0 |
| 159 | onboarding-tutorial/OnboardingTutorial.html at 390px has the section menu | pass |  |
| 160 | onboarding-tutorial/OnboardingTutorial.html at 390px logo links home | pass |  |
| 161 | legal-terms/TermsOfService.html at 1440px loads clean | pass | [] |
| 162 | legal-terms/TermsOfService.html at 1440px has no overflow | pass | 0 |
| 163 | legal-terms/TermsOfService.html at 1440px has the section menu | pass |  |
| 164 | legal-terms/TermsOfService.html at 1440px logo links home | pass |  |
| 165 | legal-terms/TermsOfService.html at 390px loads clean | pass | [] |
| 166 | legal-terms/TermsOfService.html at 390px has no overflow | pass | 0 |
| 167 | legal-terms/TermsOfService.html at 390px has the section menu | pass |  |
| 168 | legal-terms/TermsOfService.html at 390px logo links home | pass |  |
| 169 | legal-privacy/PrivacyPolicy.html at 1440px loads clean | pass | [] |
| 170 | legal-privacy/PrivacyPolicy.html at 1440px has no overflow | pass | 0 |
| 171 | legal-privacy/PrivacyPolicy.html at 1440px has the section menu | pass |  |
| 172 | legal-privacy/PrivacyPolicy.html at 1440px logo links home | pass |  |
| 173 | legal-privacy/PrivacyPolicy.html at 390px loads clean | pass | [] |
| 174 | legal-privacy/PrivacyPolicy.html at 390px has no overflow | pass | 0 |
| 175 | legal-privacy/PrivacyPolicy.html at 390px has the section menu | pass |  |
| 176 | legal-privacy/PrivacyPolicy.html at 390px logo links home | pass |  |
| 177 | legal-ip/IntellectualProperty.html at 1440px loads clean | pass | [] |
| 178 | legal-ip/IntellectualProperty.html at 1440px has no overflow | pass | 0 |
| 179 | legal-ip/IntellectualProperty.html at 1440px has the section menu | pass |  |
| 180 | legal-ip/IntellectualProperty.html at 1440px logo links home | pass |  |
| 181 | legal-ip/IntellectualProperty.html at 390px loads clean | pass | [] |
| 182 | legal-ip/IntellectualProperty.html at 390px has no overflow | pass | 0 |
| 183 | legal-ip/IntellectualProperty.html at 390px has the section menu | pass |  |
| 184 | legal-ip/IntellectualProperty.html at 390px logo links home | pass |  |
| 185 | legal-disclaimers/Disclaimers.html at 1440px loads clean | pass | [] |
| 186 | legal-disclaimers/Disclaimers.html at 1440px has no overflow | pass | 0 |
| 187 | legal-disclaimers/Disclaimers.html at 1440px has the section menu | pass |  |
| 188 | legal-disclaimers/Disclaimers.html at 1440px logo links home | pass |  |
| 189 | legal-disclaimers/Disclaimers.html at 390px loads clean | pass | [] |
| 190 | legal-disclaimers/Disclaimers.html at 390px has no overflow | pass | 0 |
| 191 | legal-disclaimers/Disclaimers.html at 390px has the section menu | pass |  |
| 192 | legal-disclaimers/Disclaimers.html at 390px logo links home | pass |  |
| 193 | admin/AdminConsole.html at 1440px loads clean | pass | [] |
| 194 | admin/AdminConsole.html at 1440px has no overflow | pass | 0 |
| 195 | admin/AdminConsole.html at 1440px has the section menu | pass |  |
| 196 | admin/AdminConsole.html at 1440px logo links home | pass |  |
| 197 | admin/AdminConsole.html at 390px loads clean | pass | [] |
| 198 | admin/AdminConsole.html at 390px has no overflow | pass | 0 |
| 199 | admin/AdminConsole.html at 390px has the section menu | pass |  |
| 200 | admin/AdminConsole.html at 390px logo links home | pass |  |
| 201 | no dead links to removed pricing screens | pass |  |
| 202 | admin links point at the real console page | pass |  |
