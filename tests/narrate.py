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
import subprocess
import tempfile

from gtts import gTTS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'tutorials')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')

CLIPS = [
    ('01-getting-started', 'Getting started',
     'Read your dashboard and see which tools are optional.', [
         'Start on the dashboard. The totals show the physical activity you have logged and how many days you were active.',
         'The ring compares your active minutes with your weekly goal. The alerts above it suggest when to move.',
         'On a phone, Device sensors can estimate distance or steps on a walk. You can log everything by hand without granting access.',
         'Automations show what runs in the app. Scheduled reminders are a separate option and start switched off.',
     ]),
    ('02-log-an-activity', 'Log an activity',
     'Follow a practice walk from the phone log button to History.', [
         'On the phone layout, tap Log activity to record a session. The date starts at today; you can change it if you are logging an earlier session.',
         'Choose Walking as the category, then pick the walk you did from the activity list.',
         'Enter the minutes and choose how you felt. Tap Save activity at the bottom of the form.',
         'Open History to check that the session was saved. You can edit it there if you made a mistake.',
     ]),
    ('03-goal-history-menu', 'Goal, history and backup',
     'Change your goal, find an entry, and keep a copy of your log.', [
         'On the dashboard, choose Edit goal, type your weekly minute target, then save it.',
         'Open Activity Log to find saved sessions. Go back to Overview to search and filter the activity history.',
         'Open Menu, then Backup and export. Download JSON to keep a restorable backup, or CSV to open the numbers in a spreadsheet.',
         'When restoring JSON, read the preview first. Choose Merge to keep your current entries, or Replace only if you want to delete your current log.',
     ]),
    ('04-esports', 'Esports: tracked, not counted',
     'Log a gaming session or use the timer without changing your goal.', [
         'Find Esports tracking on the dashboard and choose Log an esports session.',
         'Pick the game and enter the minutes, then save. The message in the form explains what will and will not count.',
         'The esports panel shows gaming separately. It does not add active minutes or move your physical goal.',
         'Use the gaming session timer to time play and set a stretch reminder. Stop and save when you finish.',
     ]),
    ('05-easy-mode-and-hindi', 'Easy mode, language and the tour',
     'Find easier reading options, choose a language, or replay the tour.', [
         'The language button in the header opens the language picker. Choose Hindi or any listed language to change the supported text.',
         'Open the Accessibility button for larger text, higher contrast and less motion.',
         'For a simpler dashboard, open Menu and turn on Easy mode. It gives you larger controls and a short summary.',
         'Choose Show me how to replay the guided tour. You can skip it at any time.',
     ]),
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
    for clip_id, title, summary, lines in CLIPS:
        audio = os.path.join(OUT, clip_id + '.mp3')
        cues, t = [], 0.0
        with tempfile.TemporaryDirectory() as tmp:
            parts = []
            for index, line in enumerate(lines):
                part = os.path.join(tmp, f'{index}.mp3')
                gTTS(text=line, lang='en', tld='co.in', slow=False, timeout=20).save(part)
                end = t + duration(part)
                cues.append({'start': round(t, 3), 'end': round(end, 3), 'text': line})
                t = end
                parts.append(part)
            playlist = os.path.join(tmp, 'files.txt')
            with open(playlist, 'w', encoding='utf-8') as fh:
                fh.writelines(f"file '{part}'\n" for part in parts)
            subprocess.run([FFMPEG, '-v', 'error', '-y', '-f', 'concat', '-safe', '0',
                            '-i', playlist, '-c:a', 'copy', audio], check=True)
        total = duration(audio)
        script = ' '.join(lines)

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
