import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { tint, useHandwriting, usePalette } from '@/theme';
import { Glyph, hidden, Icon, type PressState } from '@/ui';

import { routineGlyph } from '../glyphs';
import {
  dayNames,
  daysLabel,
  formatTime,
  reminds,
  shiftTime,
  toggleDay,
  weekDates,
  weekRange,
} from '../schedule';
import type { Schedule, Weekday } from '../store';
import { CardHeader, PillText, SummaryPill } from './CardHeader';

const presets: [string, Weekday[]][] = [
  ['Every day', [1, 2, 3, 4, 5, 6, 0]],
  ['Weekdays', [1, 2, 3, 4, 5]],
  ['Weekends', [6, 0]],
];

// The days a routine is for, and the time on those days to be reminded to start it.
export function ScheduleEditor({
  schedule,
  onChange,
}: {
  schedule: Schedule;
  onChange: (schedule: Schedule) => void;
}) {
  const t = usePalette();
  const on = reminds(schedule);
  const time = formatTime(schedule.hour, schedule.minute);
  const picked = daysLabel(schedule.days);
  return (
    <View style={s.root}>
      <CardHeader glyph="calendar" title="When" detail="Its days, and a nudge to start.">
        <SummaryPill>
          <Icon name="bell" size={14} color={on ? t.accentText : t.muted} />
          <PillText muted={!on}>{on ? time : 'Off'}</PillText>
        </SummaryPill>
      </CardHeader>

      <View style={s.presets}>
        {presets.map(([label, days]) => {
          const selected = on && picked === label;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange({ ...schedule, days })}
              style={({ pressed, hovered }: PressState) => [
                s.preset,
                {
                  backgroundColor: selected
                    ? t.dark
                      ? t.gold
                      : tint(t.gold, 0.45)
                    : pressed || hovered
                      ? tint(t.sky, 0.2)
                      : t.fill,
                },
              ]}
            >
              <Text style={[s.presetText, { color: selected && t.dark ? t.onInk : t.ink }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <CalendarWeek
        days={schedule.days}
        onToggle={day => onChange({ ...schedule, days: toggleDay(schedule.days, day) })}
      />

      <ReminderPicker schedule={schedule} onChange={onChange} />

      <View style={s.note}>
        <Icon name={on ? 'bell' : 'calendar'} size={15} color={t.muted} />
        <Text style={[s.noteText, { color: t.muted }]}>
          {on
            ? Platform.OS === 'web'
              ? 'It shows on Today on the days you pick. Reminders arrive in the phone app.'
              : `It shows on Today on the days you pick, and you get a nudge at ${time}.`
            : 'No days picked, so it shows on Today every day, without a reminder.'}
        </Text>
      </View>
    </View>
  );
}

// The days as this week's tear-off calendar pages: the weekday on a coloured strip, its date below, today marked.
// The routine repeats on the same weekdays every week.
function CalendarWeek({ days, onToggle }: { days: Weekday[]; onToggle: (day: Weekday) => void }) {
  const t = usePalette();
  const now = new Date();
  const dates = weekDates(now);
  return (
    <View style={s.calendar}>
      <View style={s.calendarHead}>
        <Text style={[s.month, { color: t.ink }]}>
          This week{' '}
          <Text style={[s.range, { color: t.muted }]}>{weekRange(dates.map(d => d.date))}</Text>
        </Text>
        <Text style={[s.repeat, { color: t.muted }]}>Repeats weekly</Text>
      </View>
      <View style={s.days}>
        {dates.map(({ day, date }) => {
          const selected = days.includes(day);
          const today = date.toDateString() === now.toDateString();
          return (
            <Pressable
              key={day}
              accessibilityRole="checkbox"
              accessibilityLabel={dayNames[day]}
              accessibilityHint={today ? 'Today' : undefined}
              accessibilityState={{ checked: selected }}
              onPress={() => onToggle(day)}
              style={({ pressed, hovered }: PressState) => [
                s.page,
                selected
                  ? {
                      borderColor: t.accent,
                      backgroundColor: t.dark ? tint(t.ink, 0.12) : tint(t.gold, 0.2),
                      boxShadow: t.dark
                        ? '0px 6px 14px rgba(0,0,0,0.35)'
                        : '0px 6px 14px rgba(237,115,40,0.22)',
                    }
                  : {
                      borderColor: tint(t.ink, t.dark ? 0.2 : 0.12),
                      backgroundColor: pressed || hovered ? tint(t.sky, 0.14) : t.surface,
                    },
                { transform: [{ translateY: pressed ? 1 : selected ? -2 : 0 }] },
              ]}
            >
              <View
                style={[
                  s.strip,
                  {
                    backgroundColor: selected ? t.accent : tint(t.ink, t.dark ? 0.14 : 0.06),
                    borderBottomColor: selected
                      ? tint(t.dark ? t.canvas : '#ffffff', 0.7)
                      : tint(t.ink, t.dark ? 0.24 : 0.14),
                  },
                ]}
              >
                <View style={s.holes}>
                  {[0, 1].map(i => (
                    <View
                      key={i}
                      style={[
                        s.hole,
                        { backgroundColor: selected ? tint('#ffffff', 0.75) : t.canvas },
                      ]}
                    />
                  ))}
                </View>
                <Text style={[s.weekday, { color: selected ? '#ffffff' : t.muted }]}>
                  {dayNames[day].slice(0, 3)}
                </Text>
              </View>
              <Text
                style={[s.date, { color: selected ? t.ink : tint(t.ink, t.dark ? 0.45 : 0.38) }]}
              >
                {date.getDate()}
              </Text>
              {today ? (
                <Text style={[s.todayText, { color: selected ? t.accentText : t.accentText }]}>
                  today
                </Text>
              ) : (
                <View style={s.todaySpace} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const partOfDay = (hour: number) =>
  hour < 5
    ? 'Late at night'
    : hour < 12
      ? 'In the morning'
      : hour < 17
        ? 'In the afternoon'
        : hour < 21
          ? 'In the evening'
          : 'At night';

const quickTimes: [number, number][] = [
  [6, 30],
  [7, 30],
  [21, 0],
  [22, 0],
];

// The reminder time: the time large with AM and PM beside it, steppers to fine-tune it, and a few common
// times to tap. Dimmed until some days are picked.
function ReminderPicker({
  schedule,
  onChange,
}: {
  schedule: Schedule;
  onChange: (schedule: Schedule) => void;
}) {
  const t = usePalette();
  const on = reminds(schedule);
  const time = formatTime(schedule.hour, schedule.minute);
  const [clock, meridiem] = time.split(' ');
  const shift = (minutes: number) => onChange(shiftTime(schedule, minutes));
  const handwriting = useHandwriting();
  const evening = schedule.hour >= 17 || schedule.hour < 5;
  const [from, to] = evening
    ? t.dark
      ? ['#1f3354', '#2c2a52']
      : ['#e2edfb', '#ece5fb']
    : t.dark
      ? ['#26375a', '#5b3a29']
      : ['#fff2cc', '#ffe0cb'];
  return (
    <View
      style={[
        s.reminder,
        { borderColor: tint(evening ? t.sky : t.gold, t.dark ? 0.3 : 0.55) },
        !on && s.off,
      ]}
      pointerEvents={on ? 'auto' : 'none'}
    >
      <Svg {...hidden} width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="reminder-sky" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#reminder-sky)" />
      </Svg>
      <View {...hidden} style={s.sky}>
        <Glyph name={routineGlyph({ name: '', schedule })} size={76} />
      </View>

      <View style={s.reminderHead}>
        <Icon name="bell" size={15} color={t.accentText} />
        <Text style={[s.reminderLabel, { color: t.accentText }]}>Remind me at</Text>
      </View>

      <View style={s.timeRow}>
        <View style={s.timeText}>
          <Text accessibilityLabel={`Reminder time ${time}`} style={[s.time, { color: t.ink }]}>
            {clock}
          </Text>
          <Text style={[s.partOfDay, handwriting, { color: t.body }]}>
            {partOfDay(schedule.hour)}
          </Text>
        </View>
        <View style={[s.segments, { backgroundColor: tint(t.ink, t.dark ? 0.16 : 0.08) }]}>
          {(['AM', 'PM'] as const).map(half => {
            const selected = half === meridiem;
            return (
              <Pressable
                key={half}
                accessibilityRole="button"
                accessibilityLabel={half}
                accessibilityState={{ selected }}
                onPress={() => !selected && shift(half === 'PM' ? 720 : -720)}
                style={[s.segment, selected && { backgroundColor: t.ink }]}
              >
                <Text style={[s.segmentText, { color: selected ? t.onInk : t.muted }]}>{half}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={s.steppers}>
        <Stepper
          label="Hour"
          less={`An hour earlier than ${time}`}
          more={`An hour later than ${time}`}
          onShift={d => shift(d * 60)}
        />
        <Stepper
          label="Minutes"
          less={`5 minutes earlier than ${time}`}
          more={`5 minutes later than ${time}`}
          onShift={d => shift(d * 5)}
        />
      </View>

      <View style={s.quick}>
        {quickTimes.map(([hour, minute]) => {
          const label = formatTime(hour, minute);
          const selected = schedule.hour === hour && schedule.minute === minute;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`Remind me at ${label}`}
              accessibilityState={{ selected }}
              onPress={() => onChange({ ...schedule, hour, minute })}
              style={({ pressed, hovered }: PressState) => [
                s.quickTime,
                {
                  backgroundColor: selected
                    ? t.ink
                    : pressed || hovered
                      ? tint(t.sky, 0.22)
                      : t.surface,
                },
              ]}
            >
              <Text style={[s.quickText, { color: selected ? t.onInk : t.ink }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// A labelled pair of buttons that move the time earlier or later.
function Stepper({
  label,
  less,
  more,
  onShift,
}: {
  label: string;
  less: string;
  more: string;
  onShift: (direction: 1 | -1) => void;
}) {
  const t = usePalette();
  return (
    <View style={[s.stepper, { backgroundColor: t.surface, borderColor: tint(t.ink, 0.1) }]}>
      <StepButton icon="minus" label={less} onPress={() => onShift(-1)} />
      <Text style={[s.stepperLabel, { color: t.muted }]}>{label}</Text>
      <StepButton icon="plus" label={more} onPress={() => onShift(1)} />
    </View>
  );
}

function StepButton({
  icon,
  label,
  onPress,
}: {
  icon: 'plus' | 'minus';
  label: string;
  onPress: () => void;
}) {
  const t = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed, hovered }: PressState) => [
        s.stepButton,
        { backgroundColor: pressed || hovered ? tint(t.sky, 0.25) : t.fill },
      ]}
    >
      <Icon name={icon} size={16} strokeWidth={2.4} color={t.ink} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { gap: 18 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: { height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center' },
  presetText: { fontSize: 13, fontWeight: '600' },
  calendar: { gap: 10 },
  calendarHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  month: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  range: { fontSize: 14, fontWeight: '600' },
  repeat: { fontSize: 12, fontWeight: '600' },
  days: { flexDirection: 'row', justifyContent: 'space-between', gap: 5 },
  page: {
    flex: 1,
    maxWidth: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
  },
  strip: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 4,
    gap: 2,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
  },
  holes: { flexDirection: 'row', gap: 10 },
  hole: { width: 4, height: 4, borderRadius: 2 },
  weekday: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  date: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  todayText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  todaySpace: { height: 12, marginBottom: 6 },
  reminder: {
    gap: 14,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  off: { opacity: 0.45 },
  reminderHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reminderLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  sky: { position: 'absolute', top: 10, right: 12, opacity: 0.95 },
  timeText: { flex: 1, minWidth: 0 },
  partOfDay: { fontSize: 18, lineHeight: 22, marginTop: -2 },
  timeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  time: {
    fontSize: 54,
    lineHeight: 60,
    fontWeight: '800',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  segments: { flexDirection: 'row', padding: 3, borderRadius: 14 },
  segment: {
    width: 46,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 14, fontWeight: '800' },
  steppers: { flexDirection: 'row', gap: 10 },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 4,
    borderRadius: 22,
    borderWidth: 1,
  },
  stepperLabel: { fontSize: 13, fontWeight: '700' },
  stepButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quick: { flexDirection: 'row', gap: 6 },
  quickTime: {
    flex: 1,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
