# FitStreak contest-copy test report

Run: 2026-12-13T07:16:26.800Z
Result: **225 passed, 0 failed** (225 checks)

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 1 | preloader covers the first load | pass |  |
| 2 | preloader clears itself | pass |  |
| 3 | loads with no console errors | pass | [] |
| 4 | first run shows the welcome sheet | pass |  |
| 5 | welcome starts the guided tour | pass |  |
| 6 | tour has a step counter | pass |  |
| 7 | tour advances | pass |  |
| 8 | tour can be skipped | pass |  |
| 9 | welcome is marked as seen | pass |  |
| 10 | storage consent bar appears on a first visit | pass |  |
| 11 | consent bar says what is stored | pass |  |
| 12 | consent is remembered | pass |  |
| 13 | consent bar does not come back | pass |  |
| 14 | fresh log: total is 0 min | pass | 0 min |
| 15 | fresh log: 0 / 7 active days | pass | 0 / 7 |
| 16 | fresh log: goal reads 0 / 300 min | pass | 0 / 300 min |
| 17 | fresh log: no saved rows | pass | 0 |
| 18 | fresh log: empty state explains itself | pass |  |
| 19 | fresh log: empty state offers the demo button | pass |  |
| 20 | fresh log: demo banner is hidden | pass |  |
| 21 | fresh log: asks for a first session | pass |  directions_run No activity logged yet. Log your first session today! Log now flag You're 300 minutes short of this week's goal.  |
| 22 | real entry: total is 30 min | pass | 30 min |
| 23 | real entry: 1 / 7 active days | pass | 1 / 7 |
| 24 | real entry: goal reads 30 / 300 min | pass | 30 / 300 min |
| 25 | real entry: ring at 10% | pass | 10% |
| 26 | real entry: one saved row | pass | 1 |
| 27 | real entry: shortfall alert recomputed | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 28 | real entry: inactivity alert cleared | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 29 | real entry: still no demo banner | pass |  |
| 30 | real entry survives a reload | pass | 30 min |
| 31 | deleting the last entry restores the empty state | pass |  |
| 32 | deleting the last entry zeroes the total | pass | 0 min |
| 33 | demo load: physical total is 180 min | pass | 180 min |
| 34 | demo load: physical active days is 4 / 7 | pass | 4 / 7 |
| 35 | demo load: goal reads 180 / 300 min | pass | 180 / 300 min |
| 36 | demo load: goal ring at 60% | pass | 60% |
| 37 | demo load: inactivity alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 38 | demo load: shortfall alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 39 | demo load: history shows all 6 records including esports | pass | 6 |
| 40 | demo load: banner names the demo and offers a clear | pass |  |
| 41 | esports row is labelled tracked | pass |  |
| 42 | chart lists 5 physical activities | pass | 7 |
| 43 | chart has a tracked-not-counted section | pass |  |
| 44 | chart shows esports 30 min outside the total | pass |  |
| 45 | esports panel says tracked, not counted | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on thei |
| 46 | esports panel shows the week total | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks  |
| 47 | esports panel names the top title | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 48 | esports panel states the physical/esports split | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 49 | esports button opens the log preset to Esports | pass |  |
| 50 | esports note appears in the dialog | pass |  |
| 51 | esports entry does not change total minutes | pass | 180 min -> 180 min |
| 52 | esports entry does not change active days | pass | 4 / 7 -> 4 / 7 |
| 53 | esports entry does not change goal progress | pass | 180 / 300 min/60% -> 180 / 300 min/60% |
| 54 | esports entry does not change either alert | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 55 | esports entry is still recorded in history | pass | 7 |
| 56 | tracked total now includes 90 more minutes | pass |  |
| 57 | esports panel picks up the new session | pass |  |
| 58 | trend and best day unchanged by esports | pass | 65 min |
| 59 | physical entry raises the total to 200 | pass | 200 min |
| 60 | physical entry raises active days to 5 | pass | 5 / 7 |
| 61 | physical entry changes the shortfall alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 62 | physical entry clears the inactivity alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 63 | state persists after reload | pass | 200 min / 8 |
| 64 | deleting both restores 180 min | pass | 180 min |
| 65 | edit recalculates the total | pass | 195 min |
| 66 | edit keeps the record count | pass | 6 |
| 67 | search narrows the history | pass | 1 |
| 68 | clear filters restores all rows | pass | 6 |
| 69 | demo banner clears the sample week | pass | 0 min |
| 70 | cleared log is empty again | pass |  |
| 71 | ?demo=1 loads the sample week from a link | pass | 180 min |
| 72 | ?demo=1 cleans the URL | pass |  |
| 73 | logo links to the homepage | pass |  |
| 74 | menu button exists | pass |  |
| 75 | menu opens with every section | pass | 13 |
| 76 | menu carries the tutorials | pass |  |
| 77 | menu has no admin entry | pass |  |
| 78 | menu marks the current page | pass |  |
| 79 | menu carries the data actions | pass |  |
| 80 | menu closes on a second click | pass |  |
| 81 | homepage loads clean | pass | [] |
| 82 | homepage explains how esports works | pass |  |
| 83 | homepage offers demo and fresh starts | pass |  |
| 84 | an internal link shows the preloader before navigating | pass |  |
| 85 | homepage demo button opens the dashboard with the sample week | pass | 180 min |
| 86 | homepage fresh button opens an empty log | pass | 0 min |
| 87 | ?reset=1 empties the log | pass | 0 min |
| 88 | mobile loads with no console errors | pass | [] |
| 89 | mobile starts empty too | pass | 0 min |
| 90 | mobile empty state offers the demo | pass |  |
| 91 | mobile demo load: 180 min | pass | 180 min |
| 92 | mobile demo load: 4 / 7 days | pass | 4 / 7 |
| 93 | mobile demo load: 180 / 300 min | pass | 180 / 300 min |
| 94 | mobile: exact inactivity alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 95 | mobile: exact 120-minute shortfall alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 96 | mobile: esports card explains the rule | pass |  |
| 97 | mobile: esports card counts the session | pass |  |
| 98 | mobile esports button presets the category | pass |  |
| 99 | mobile: esports entry leaves total unchanged | pass | 180 min |
| 100 | mobile: esports entry leaves active days unchanged | pass | 4 / 7 |
| 101 | mobile: esports entry leaves alerts unchanged | pass |  |
| 102 | mobile: esports entry is visible in history | pass |  |
| 103 | mobile edit opens with the record loaded | pass | 45 |
| 104 | mobile: editing the esports row leaves the physical total at 180 | pass | 180 min |
| 105 | mobile: editing a physical row recalculates the total | pass | 195 min |
| 106 | mobile delete removes the row without an error | pass | 7 -> 6 |
| 107 | mobile delete raised no console error | pass | [] |
| 108 | mobile custom category reveals a title field | pass |  |
| 109 | mobile custom entry is saved | pass |  |
| 110 | mobile: no horizontal overflow | pass | 0 |
| 111 | fresh phone: total is 0 min | pass | 0 min |
| 112 | fresh phone: 0 / 7 active days | pass | 0 / 7 |
| 113 | fresh phone: goal is 0 / 300 min | pass | 0 / 300 min |
| 114 | fresh phone: demo banner hidden | pass |  |
| 115 | easy mode switches on | pass |  |
| 116 | easy mode shows a plain summary | pass |  |
| 117 | easy summary states the real numbers | pass |  |
| 118 | language picker lists every language | pass | 7 |
| 119 | language switch marks the page Hindi | pass |  |
| 120 | language switch translates the alert | pass | 
          
            
              directions_run
              3 दिन से कोई गतिविधि दर्ज नहीं है। चलिए शुरू करें!
  |
| 121 | language switch translates the menu | pass | homeहोमdashboardडैशबोर्डsports_esportsईस्पोर्ट्स लॉग और गेम्सpublicदुनिया भर की गतिविधियाँtuneगतिविधियाँ बदलेंsmart_disp |
| 122 | Hinglish is applied | pass | 
          
            
              directions_run
              3 din se koi activity  |
| 123 | language choice persists across a reload | pass |  |
| 124 | easy mode switches off again | pass |  |
| 125 | coach plan offers sessions | pass | 3 |
| 126 | logging a planned session changes the total | pass | 180 min -> 240 min |
| 127 | automation panel lists live states | pass |  |
| 128 | weekly report is generated | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes |
| 129 | weekly report keeps esports separate | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes: 240 of 300 (80%)
Active days: 5 of 7
Streak: 1 day(s)
Best day: 65 min on 2026-12-08
Average energy after sessions: 4. |
| 130 | admin console loads clean | pass | [] |
| 131 | admin console shows dataset stats | pass |  |
| 132 | admin console has every workflow tab | pass | 6 |
| 133 | admin health checks ran | pass |  |
| 134 | admin records tab lists the dataset | pass | 7 |
| 135 | admin can change the weekly goal | pass | 420 |
| 136 | admin import previews before writing | pass |  |
| 137 | admin audit log records the goal change | pass |  |
| 138 | admin can reload the demo week | pass |  |
| 139 | admin console has no horizontal overflow | pass | 0 |
| 140 | esports-directory/EsportsDirectory.html at 1440px loads clean | pass | [] |
| 141 | esports-directory/EsportsDirectory.html at 1440px has no overflow | pass | 0 |
| 142 | esports-directory/EsportsDirectory.html at 1440px has the section menu | pass |  |
| 143 | esports-directory/EsportsDirectory.html at 1440px logo links home | pass |  |
| 144 | esports-directory/EsportsDirectory.html at 390px loads clean | pass | [] |
| 145 | esports-directory/EsportsDirectory.html at 390px has no overflow | pass | 0 |
| 146 | esports-directory/EsportsDirectory.html at 390px has the section menu | pass |  |
| 147 | esports-directory/EsportsDirectory.html at 390px logo links home | pass |  |
| 148 | global-discovery/TraditionalGlobalDiscovery.html at 1440px loads clean | pass | [] |
| 149 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has no overflow | pass | 0 |
| 150 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has the section menu | pass |  |
| 151 | global-discovery/TraditionalGlobalDiscovery.html at 1440px logo links home | pass |  |
| 152 | global-discovery/TraditionalGlobalDiscovery.html at 390px loads clean | pass | [] |
| 153 | global-discovery/TraditionalGlobalDiscovery.html at 390px has no overflow | pass | 0 |
| 154 | global-discovery/TraditionalGlobalDiscovery.html at 390px has the section menu | pass |  |
| 155 | global-discovery/TraditionalGlobalDiscovery.html at 390px logo links home | pass |  |
| 156 | sports-customization/SportsCustomizationDashboard.html at 1440px loads clean | pass | [] |
| 157 | sports-customization/SportsCustomizationDashboard.html at 1440px has no overflow | pass | 0 |
| 158 | sports-customization/SportsCustomizationDashboard.html at 1440px has the section menu | pass |  |
| 159 | sports-customization/SportsCustomizationDashboard.html at 1440px logo links home | pass |  |
| 160 | sports-customization/SportsCustomizationDashboard.html at 390px loads clean | pass | [] |
| 161 | sports-customization/SportsCustomizationDashboard.html at 390px has no overflow | pass | 0 |
| 162 | sports-customization/SportsCustomizationDashboard.html at 390px has the section menu | pass |  |
| 163 | sports-customization/SportsCustomizationDashboard.html at 390px logo links home | pass |  |
| 164 | onboarding-tutorial/OnboardingTutorial.html at 1440px loads clean | pass | [] |
| 165 | onboarding-tutorial/OnboardingTutorial.html at 1440px has no overflow | pass | 0 |
| 166 | onboarding-tutorial/OnboardingTutorial.html at 1440px has the section menu | pass |  |
| 167 | onboarding-tutorial/OnboardingTutorial.html at 1440px logo links home | pass |  |
| 168 | onboarding-tutorial/OnboardingTutorial.html at 390px loads clean | pass | [] |
| 169 | onboarding-tutorial/OnboardingTutorial.html at 390px has no overflow | pass | 0 |
| 170 | onboarding-tutorial/OnboardingTutorial.html at 390px has the section menu | pass |  |
| 171 | onboarding-tutorial/OnboardingTutorial.html at 390px logo links home | pass |  |
| 172 | legal-terms/TermsOfService.html at 1440px loads clean | pass | [] |
| 173 | legal-terms/TermsOfService.html at 1440px has no overflow | pass | 0 |
| 174 | legal-terms/TermsOfService.html at 1440px has the section menu | pass |  |
| 175 | legal-terms/TermsOfService.html keeps legal text in English with a note when translated | pass |  |
| 176 | legal-terms/TermsOfService.html at 1440px logo links home | pass |  |
| 177 | legal-terms/TermsOfService.html at 390px loads clean | pass | [] |
| 178 | legal-terms/TermsOfService.html at 390px has no overflow | pass | 0 |
| 179 | legal-terms/TermsOfService.html at 390px has the section menu | pass |  |
| 180 | legal-terms/TermsOfService.html at 390px logo links home | pass |  |
| 181 | legal-privacy/PrivacyPolicy.html at 1440px loads clean | pass | [] |
| 182 | legal-privacy/PrivacyPolicy.html at 1440px has no overflow | pass | 0 |
| 183 | legal-privacy/PrivacyPolicy.html at 1440px has the section menu | pass |  |
| 184 | legal-privacy/PrivacyPolicy.html keeps legal text in English with a note when translated | pass |  |
| 185 | legal-privacy/PrivacyPolicy.html at 1440px logo links home | pass |  |
| 186 | legal-privacy/PrivacyPolicy.html at 390px loads clean | pass | [] |
| 187 | legal-privacy/PrivacyPolicy.html at 390px has no overflow | pass | 0 |
| 188 | legal-privacy/PrivacyPolicy.html at 390px has the section menu | pass |  |
| 189 | legal-privacy/PrivacyPolicy.html at 390px logo links home | pass |  |
| 190 | legal-ip/IntellectualProperty.html at 1440px loads clean | pass | [] |
| 191 | legal-ip/IntellectualProperty.html at 1440px has no overflow | pass | 0 |
| 192 | legal-ip/IntellectualProperty.html at 1440px has the section menu | pass |  |
| 193 | legal-ip/IntellectualProperty.html keeps legal text in English with a note when translated | pass |  |
| 194 | legal-ip/IntellectualProperty.html at 1440px logo links home | pass |  |
| 195 | legal-ip/IntellectualProperty.html at 390px loads clean | pass | [] |
| 196 | legal-ip/IntellectualProperty.html at 390px has no overflow | pass | 0 |
| 197 | legal-ip/IntellectualProperty.html at 390px has the section menu | pass |  |
| 198 | legal-ip/IntellectualProperty.html at 390px logo links home | pass |  |
| 199 | legal-disclaimers/Disclaimers.html at 1440px loads clean | pass | [] |
| 200 | legal-disclaimers/Disclaimers.html at 1440px has no overflow | pass | 0 |
| 201 | legal-disclaimers/Disclaimers.html at 1440px has the section menu | pass |  |
| 202 | legal-disclaimers/Disclaimers.html keeps legal text in English with a note when translated | pass |  |
| 203 | legal-disclaimers/Disclaimers.html at 1440px logo links home | pass |  |
| 204 | legal-disclaimers/Disclaimers.html at 390px loads clean | pass | [] |
| 205 | legal-disclaimers/Disclaimers.html at 390px has no overflow | pass | 0 |
| 206 | legal-disclaimers/Disclaimers.html at 390px has the section menu | pass |  |
| 207 | legal-disclaimers/Disclaimers.html at 390px logo links home | pass |  |
| 208 | admin/AdminConsole.html at 1440px loads clean | pass | [] |
| 209 | admin/AdminConsole.html at 1440px has no overflow | pass | 0 |
| 210 | admin/AdminConsole.html at 1440px has the section menu | pass |  |
| 211 | admin/AdminConsole.html at 1440px logo links home | pass |  |
| 212 | admin/AdminConsole.html at 390px loads clean | pass | [] |
| 213 | admin/AdminConsole.html at 390px has no overflow | pass | 0 |
| 214 | admin/AdminConsole.html at 390px has the section menu | pass |  |
| 215 | admin/AdminConsole.html at 390px logo links home | pass |  |
| 216 | tutorials/Tutorials.html at 1440px loads clean | pass | [] |
| 217 | tutorials/Tutorials.html at 1440px has no overflow | pass | 0 |
| 218 | tutorials/Tutorials.html at 1440px has the section menu | pass |  |
| 219 | tutorials/Tutorials.html at 1440px logo links home | pass |  |
| 220 | tutorials/Tutorials.html at 390px loads clean | pass | [] |
| 221 | tutorials/Tutorials.html at 390px has no overflow | pass | 0 |
| 222 | tutorials/Tutorials.html at 390px has the section menu | pass |  |
| 223 | tutorials/Tutorials.html at 390px logo links home | pass |  |
| 224 | no dead links to removed pricing screens | pass |  |
| 225 | the app never links to the admin console | pass |  |
