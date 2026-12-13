#!/usr/bin/env python3
"""Generates the tutorial narration audio and the caption files.

    pip install gtts
    python3 tests/narrate.py

Writes assets/tutorials/<clip>.mp3 (speech, Google Translate TTS via gTTS, build time only),
assets/tutorials/<clip>.vtt (WebVTT captions timed from the narration) and js/tutorials-data.js
(the manifest the player reads). Re-run tests/record-tutorials.mjs afterwards to mux the new audio
onto fresh recordings.
"""
import json
import os
import re
import subprocess

from gtts import gTTS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'tutorials')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')

CLIPS = [
    ('01-getting-started', 'Getting started',
     'What FitStreak tracks, and the two alerts that tell you when to move.',
     'Welcome to FitStreak. This is a simple tracker for how much you move. The dashboard shows '
     'the minutes you have logged this week against your weekly goal, how many days you were '
     'active, and two alerts that tell you when to move and how far you are from the goal. '
     'Everything you enter stays in this browser.'),
    ('02-log-an-activity', 'Log an activity',
     'From the Log activity button to a saved session in under a minute.',
     'Press Log activity. Pick the date, choose a category, tap the activity you did, then type '
     'the minutes. Rate how you feel afterwards, and save. The ring, the active days, the chart '
     'and both alerts update straight away, and the session appears in your history.'),
    ('03-goal-history-menu', 'Goal, history and the menu',
     'Change the weekly goal, find any session, and move between screens.',
     'Press Edit goal to change the weekly target. In the history you can search, filter by '
     'category or date, and edit or delete any row, and every total recalculates. The menu holds '
     'every other screen, the demo data and your backup.'),
    ('04-esports', 'Esports: tracked, not counted',
     'Why gaming has its own panel and never moves your physical numbers.',
     'Gaming is tracked too, but it is not physical activity. Esports sessions are saved in your '
     'history and measured in their own panel: minutes, sessions, top game and last session. '
     'They never change your active minutes, active days, goal, streak or alerts.'),
    ('05-easy-mode-and-hindi', 'Easy mode, language and the tour',
     'Larger text, a plain summary, the language switch and the guided tour.',
     'If the screen feels busy, open the menu and turn on Easy mode. Larger text, bigger buttons '
     'and a plain summary of your week. The same menu changes the language, and replays the '
     'guided tour whenever you want.'),
]


def duration(path):
    out = subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration',
                          '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip()
    return float(out)


def stamp(seconds):
    return '%02d:%02d:%06.3f' % (int(seconds // 3600), int((seconds % 3600) // 60), seconds % 60)


def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = []
    for clip_id, title, summary, script in CLIPS:
        audio = os.path.join(OUT, clip_id + '.mp3')
        gTTS(text=script, lang='en', tld='co.in', slow=False).save(audio)
        total = duration(audio)

        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', script) if s.strip()]
        chars = sum(len(s) for s in sentences) or 1
        cues, t = [], 0.0
        for sentence in sentences:
            share = total * (len(sentence) / chars)
            cues.append({'start': round(t, 2), 'end': round(t + share, 2), 'text': sentence})
            t += share

        vtt = ['WEBVTT', '']
        for cue in cues:
            vtt += ['%s --> %s' % (stamp(cue['start']), stamp(cue['end'])), cue['text'], '']
        with open(os.path.join(OUT, clip_id + '.vtt'), 'w', encoding='utf-8') as fh:
            fh.write('\n'.join(vtt))

        manifest.append({
            'id': clip_id, 'title': title, 'summary': summary, 'duration': round(total, 1),
            'script': script, 'captions': cues,
            'audio': '../assets/tutorials/%s.mp3' % clip_id,
            'video': '../assets/tutorials/%s.mp4' % clip_id,
            'captionsTrack': '../assets/tutorials/%s.vtt' % clip_id,
        })
        print('narrated', clip_id, round(total, 1), 's')

    with open(os.path.join(ROOT, 'js', 'tutorials-data.js'), 'w', encoding='utf-8') as fh:
        fh.write('window.FITSTREAK_TUTORIALS = ' + json.dumps(manifest, indent=1, ensure_ascii=False) + ';\n')
    print('wrote js/tutorials-data.js with', len(manifest), 'clips')


if __name__ == '__main__':
    main()
