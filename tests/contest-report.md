# FitStreak contest-copy test report

Run: 2026-12-13T06:39:36.701Z
Result: **215 passed, 0 failed** (215 checks)

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 1 | loads with no console errors | pass | [] |
| 2 | first run shows the welcome sheet | pass |  |
| 3 | welcome starts the guided tour | pass |  |
| 4 | tour has a step counter | pass |  |
| 5 | tour advances | pass |  |
| 6 | tour can be skipped | pass |  |
| 7 | welcome is marked as seen | pass |  |
| 8 | storage consent bar appears on a first visit | pass |  |
| 9 | consent bar says what is stored | pass |  |
| 10 | consent is remembered | pass |  |
| 11 | consent bar does not come back | pass |  |
| 12 | fresh log: total is 0 min | pass | 0 min |
| 13 | fresh log: 0 / 7 active days | pass | 0 / 7 |
| 14 | fresh log: goal reads 0 / 300 min | pass | 0 / 300 min |
| 15 | fresh log: no saved rows | pass | 0 |
| 16 | fresh log: empty state explains itself | pass |  |
| 17 | fresh log: empty state offers the demo button | pass |  |
| 18 | fresh log: demo banner is hidden | pass |  |
| 19 | fresh log: asks for a first session | pass |  directions_run No activity logged yet. Log your first session today! Log now flag You're 300 minutes short of this week's goal.  |
| 20 | real entry: total is 30 min | pass | 30 min |
| 21 | real entry: 1 / 7 active days | pass | 1 / 7 |
| 22 | real entry: goal reads 30 / 300 min | pass | 30 / 300 min |
| 23 | real entry: ring at 10% | pass | 10% |
| 24 | real entry: one saved row | pass | 1 |
| 25 | real entry: shortfall alert recomputed | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 26 | real entry: inactivity alert cleared | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 27 | real entry: still no demo banner | pass |  |
| 28 | real entry survives a reload | pass | 30 min |
| 29 | deleting the last entry restores the empty state | pass |  |
| 30 | deleting the last entry zeroes the total | pass | 0 min |
| 31 | demo load: physical total is 180 min | pass | 180 min |
| 32 | demo load: physical active days is 4 / 7 | pass | 4 / 7 |
| 33 | demo load: goal reads 180 / 300 min | pass | 180 / 300 min |
| 34 | demo load: goal ring at 60% | pass | 60% |
| 35 | demo load: inactivity alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 36 | demo load: shortfall alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 37 | demo load: history shows all 6 records including esports | pass | 6 |
| 38 | demo load: banner names the demo and offers a clear | pass |  |
| 39 | esports row is labelled tracked | pass |  |
| 40 | chart lists 5 physical activities | pass | 7 |
| 41 | chart has a tracked-not-counted section | pass |  |
| 42 | chart shows esports 30 min outside the total | pass |  |
| 43 | esports panel says tracked, not counted | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on thei |
| 44 | esports panel shows the week total | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks  |
| 45 | esports panel names the top title | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 46 | esports panel states the physical/esports split | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 47 | esports button opens the log preset to Esports | pass |  |
| 48 | esports note appears in the dialog | pass |  |
| 49 | esports entry does not change total minutes | pass | 180 min -> 180 min |
| 50 | esports entry does not change active days | pass | 4 / 7 -> 4 / 7 |
| 51 | esports entry does not change goal progress | pass | 180 / 300 min/60% -> 180 / 300 min/60% |
| 52 | esports entry does not change either alert | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 53 | esports entry is still recorded in history | pass | 7 |
| 54 | tracked total now includes 90 more minutes | pass |  |
| 55 | esports panel picks up the new session | pass |  |
| 56 | trend and best day unchanged by esports | pass | 65 min |
| 57 | physical entry raises the total to 200 | pass | 200 min |
| 58 | physical entry raises active days to 5 | pass | 5 / 7 |
| 59 | physical entry changes the shortfall alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 60 | physical entry clears the inactivity alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 61 | state persists after reload | pass | 200 min / 8 |
| 62 | deleting both restores 180 min | pass | 180 min |
| 63 | edit recalculates the total | pass | 195 min |
| 64 | edit keeps the record count | pass | 6 |
| 65 | search narrows the history | pass | 1 |
| 66 | clear filters restores all rows | pass | 6 |
| 67 | demo banner clears the sample week | pass | 0 min |
| 68 | cleared log is empty again | pass |  |
| 69 | ?demo=1 loads the sample week from a link | pass | 180 min |
| 70 | ?demo=1 cleans the URL | pass |  |
| 71 | logo links to the homepage | pass |  |
| 72 | menu button exists | pass |  |
| 73 | menu opens with every section | pass | 14 |
| 74 | menu carries the tutorials | pass |  |
| 75 | menu carries the admin console | pass |  |
| 76 | menu marks the current page | pass |  |
| 77 | menu carries the data actions | pass |  |
| 78 | menu closes on a second click | pass |  |
| 79 | homepage loads clean | pass | [] |
| 80 | homepage explains how esports works | pass |  |
| 81 | homepage offers demo and fresh starts | pass |  |
| 82 | homepage demo button opens the dashboard with the sample week | pass | 180 min |
| 83 | homepage fresh button opens an empty log | pass | 0 min |
| 84 | ?reset=1 empties the log | pass | 0 min |
| 85 | mobile loads with no console errors | pass | [] |
| 86 | mobile starts empty too | pass | 0 min |
| 87 | mobile empty state offers the demo | pass |  |
| 88 | mobile demo load: 180 min | pass | 180 min |
| 89 | mobile demo load: 4 / 7 days | pass | 4 / 7 |
| 90 | mobile demo load: 180 / 300 min | pass | 180 / 300 min |
| 91 | mobile: exact inactivity alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 92 | mobile: exact 120-minute shortfall alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 93 | mobile: esports card explains the rule | pass |  |
| 94 | mobile: esports card counts the session | pass |  |
| 95 | mobile esports button presets the category | pass |  |
| 96 | mobile: esports entry leaves total unchanged | pass | 180 min |
| 97 | mobile: esports entry leaves active days unchanged | pass | 4 / 7 |
| 98 | mobile: esports entry leaves alerts unchanged | pass |  |
| 99 | mobile: esports entry is visible in history | pass |  |
| 100 | mobile edit opens with the record loaded | pass | 45 |
| 101 | mobile: editing the esports row leaves the physical total at 180 | pass | 180 min |
| 102 | mobile: editing a physical row recalculates the total | pass | 195 min |
| 103 | mobile delete removes the row without an error | pass | 7 -> 6 |
| 104 | mobile delete raised no console error | pass | [] |
| 105 | mobile custom category reveals a title field | pass |  |
| 106 | mobile custom entry is saved | pass |  |
| 107 | mobile: no horizontal overflow | pass | 0 |
| 108 | fresh phone: total is 0 min | pass | 0 min |
| 109 | fresh phone: 0 / 7 active days | pass | 0 / 7 |
| 110 | fresh phone: goal is 0 / 300 min | pass | 0 / 300 min |
| 111 | fresh phone: demo banner hidden | pass |  |
| 112 | easy mode switches on | pass |  |
| 113 | easy mode shows a plain summary | pass |  |
| 114 | easy summary states the real numbers | pass |  |
| 115 | language switch marks the page Hindi | pass |  |
| 116 | language switch translates the alert | pass | 
          
            
              directions_run
              3 दिन से कोई गतिविधि दर्ज नहीं है। चलिए शुरू करें!
  |
| 117 | language switch translates the menu | pass |  |
| 118 | easy mode switches off again | pass |  |
| 119 | coach plan offers sessions | pass | 3 |
| 120 | logging a planned session changes the total | pass | 180 min -> 240 min |
| 121 | automation panel lists live states | pass |  |
| 122 | weekly report is generated | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes |
| 123 | weekly report keeps esports separate | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes: 240 of 300 (80%)
Active days: 5 of 7
Streak: 1 day(s)
Best day: 65 min on 2026-12-08
Average energy after sessions: 4. |
| 124 | admin console loads clean | pass | [] |
| 125 | admin console shows dataset stats | pass |  |
| 126 | admin console has every workflow tab | pass | 6 |
| 127 | admin health checks ran | pass |  |
| 128 | admin records tab lists the dataset | pass | 7 |
| 129 | admin can change the weekly goal | pass | 420 |
| 130 | admin import previews before writing | pass |  |
| 131 | admin audit log records the goal change | pass |  |
| 132 | admin can reload the demo week | pass |  |
| 133 | admin console has no horizontal overflow | pass | 0 |
| 134 | esports-directory/EsportsDirectory.html at 1440px loads clean | pass | [] |
| 135 | esports-directory/EsportsDirectory.html at 1440px has no overflow | pass | 0 |
| 136 | esports-directory/EsportsDirectory.html at 1440px has the section menu | pass |  |
| 137 | esports-directory/EsportsDirectory.html at 1440px logo links home | pass |  |
| 138 | esports-directory/EsportsDirectory.html at 390px loads clean | pass | [] |
| 139 | esports-directory/EsportsDirectory.html at 390px has no overflow | pass | 0 |
| 140 | esports-directory/EsportsDirectory.html at 390px has the section menu | pass |  |
| 141 | esports-directory/EsportsDirectory.html at 390px logo links home | pass |  |
| 142 | global-discovery/TraditionalGlobalDiscovery.html at 1440px loads clean | pass | [] |
| 143 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has no overflow | pass | 0 |
| 144 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has the section menu | pass |  |
| 145 | global-discovery/TraditionalGlobalDiscovery.html at 1440px logo links home | pass |  |
| 146 | global-discovery/TraditionalGlobalDiscovery.html at 390px loads clean | pass | [] |
| 147 | global-discovery/TraditionalGlobalDiscovery.html at 390px has no overflow | pass | 0 |
| 148 | global-discovery/TraditionalGlobalDiscovery.html at 390px has the section menu | pass |  |
| 149 | global-discovery/TraditionalGlobalDiscovery.html at 390px logo links home | pass |  |
| 150 | sports-customization/SportsCustomizationDashboard.html at 1440px loads clean | pass | [] |
| 151 | sports-customization/SportsCustomizationDashboard.html at 1440px has no overflow | pass | 0 |
| 152 | sports-customization/SportsCustomizationDashboard.html at 1440px has the section menu | pass |  |
| 153 | sports-customization/SportsCustomizationDashboard.html at 1440px logo links home | pass |  |
| 154 | sports-customization/SportsCustomizationDashboard.html at 390px loads clean | pass | [] |
| 155 | sports-customization/SportsCustomizationDashboard.html at 390px has no overflow | pass | 0 |
| 156 | sports-customization/SportsCustomizationDashboard.html at 390px has the section menu | pass |  |
| 157 | sports-customization/SportsCustomizationDashboard.html at 390px logo links home | pass |  |
| 158 | onboarding-tutorial/OnboardingTutorial.html at 1440px loads clean | pass | [] |
| 159 | onboarding-tutorial/OnboardingTutorial.html at 1440px has no overflow | pass | 0 |
| 160 | onboarding-tutorial/OnboardingTutorial.html at 1440px has the section menu | pass |  |
| 161 | onboarding-tutorial/OnboardingTutorial.html at 1440px logo links home | pass |  |
| 162 | onboarding-tutorial/OnboardingTutorial.html at 390px loads clean | pass | [] |
| 163 | onboarding-tutorial/OnboardingTutorial.html at 390px has no overflow | pass | 0 |
| 164 | onboarding-tutorial/OnboardingTutorial.html at 390px has the section menu | pass |  |
| 165 | onboarding-tutorial/OnboardingTutorial.html at 390px logo links home | pass |  |
| 166 | legal-terms/TermsOfService.html at 1440px loads clean | pass | [] |
| 167 | legal-terms/TermsOfService.html at 1440px has no overflow | pass | 0 |
| 168 | legal-terms/TermsOfService.html at 1440px has the section menu | pass |  |
| 169 | legal-terms/TermsOfService.html at 1440px logo links home | pass |  |
| 170 | legal-terms/TermsOfService.html at 390px loads clean | pass | [] |
| 171 | legal-terms/TermsOfService.html at 390px has no overflow | pass | 0 |
| 172 | legal-terms/TermsOfService.html at 390px has the section menu | pass |  |
| 173 | legal-terms/TermsOfService.html at 390px logo links home | pass |  |
| 174 | legal-privacy/PrivacyPolicy.html at 1440px loads clean | pass | [] |
| 175 | legal-privacy/PrivacyPolicy.html at 1440px has no overflow | pass | 0 |
| 176 | legal-privacy/PrivacyPolicy.html at 1440px has the section menu | pass |  |
| 177 | legal-privacy/PrivacyPolicy.html at 1440px logo links home | pass |  |
| 178 | legal-privacy/PrivacyPolicy.html at 390px loads clean | pass | [] |
| 179 | legal-privacy/PrivacyPolicy.html at 390px has no overflow | pass | 0 |
| 180 | legal-privacy/PrivacyPolicy.html at 390px has the section menu | pass |  |
| 181 | legal-privacy/PrivacyPolicy.html at 390px logo links home | pass |  |
| 182 | legal-ip/IntellectualProperty.html at 1440px loads clean | pass | [] |
| 183 | legal-ip/IntellectualProperty.html at 1440px has no overflow | pass | 0 |
| 184 | legal-ip/IntellectualProperty.html at 1440px has the section menu | pass |  |
| 185 | legal-ip/IntellectualProperty.html at 1440px logo links home | pass |  |
| 186 | legal-ip/IntellectualProperty.html at 390px loads clean | pass | [] |
| 187 | legal-ip/IntellectualProperty.html at 390px has no overflow | pass | 0 |
| 188 | legal-ip/IntellectualProperty.html at 390px has the section menu | pass |  |
| 189 | legal-ip/IntellectualProperty.html at 390px logo links home | pass |  |
| 190 | legal-disclaimers/Disclaimers.html at 1440px loads clean | pass | [] |
| 191 | legal-disclaimers/Disclaimers.html at 1440px has no overflow | pass | 0 |
| 192 | legal-disclaimers/Disclaimers.html at 1440px has the section menu | pass |  |
| 193 | legal-disclaimers/Disclaimers.html at 1440px logo links home | pass |  |
| 194 | legal-disclaimers/Disclaimers.html at 390px loads clean | pass | [] |
| 195 | legal-disclaimers/Disclaimers.html at 390px has no overflow | pass | 0 |
| 196 | legal-disclaimers/Disclaimers.html at 390px has the section menu | pass |  |
| 197 | legal-disclaimers/Disclaimers.html at 390px logo links home | pass |  |
| 198 | admin/AdminConsole.html at 1440px loads clean | pass | [] |
| 199 | admin/AdminConsole.html at 1440px has no overflow | pass | 0 |
| 200 | admin/AdminConsole.html at 1440px has the section menu | pass |  |
| 201 | admin/AdminConsole.html at 1440px logo links home | pass |  |
| 202 | admin/AdminConsole.html at 390px loads clean | pass | [] |
| 203 | admin/AdminConsole.html at 390px has no overflow | pass | 0 |
| 204 | admin/AdminConsole.html at 390px has the section menu | pass |  |
| 205 | admin/AdminConsole.html at 390px logo links home | pass |  |
| 206 | tutorials/Tutorials.html at 1440px loads clean | pass | [] |
| 207 | tutorials/Tutorials.html at 1440px has no overflow | pass | 0 |
| 208 | tutorials/Tutorials.html at 1440px has the section menu | pass |  |
| 209 | tutorials/Tutorials.html at 1440px logo links home | pass |  |
| 210 | tutorials/Tutorials.html at 390px loads clean | pass | [] |
| 211 | tutorials/Tutorials.html at 390px has no overflow | pass | 0 |
| 212 | tutorials/Tutorials.html at 390px has the section menu | pass |  |
| 213 | tutorials/Tutorials.html at 390px logo links home | pass |  |
| 214 | no dead links to removed pricing screens | pass |  |
| 215 | admin links point at the real console page | pass |  |
