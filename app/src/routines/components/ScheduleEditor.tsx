import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { tint, usePalette } from '@/theme';
import { Icon, type PressState } from '@/ui';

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
                    ? tint(t.accent, t.dark ? 0.2 : 0.14)
                    : pressed || hovered
                      ? t.fill
                      : t.surface,
                },
              ]}
            >
              <Text style={[s.presetText, { color: selected ? t.accentText : t.muted }]}>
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

// The week's dates use the same quiet teal selection as navigation, with today explicitly labelled.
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
                      backgroundColor: t.fill,
                    }
                  : {
                      borderColor: tint(t.ink, t.dark ? 0.2 : 0.12),
                      backgroundColor: pressed || hovered ? tint(t.sky, 0.14) : t.surface,
                    },
                { opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <View
                style={[
                  s.strip,
                  {
                    backgroundColor: selected ? tint(t.accent, 0.14) : t.fill,
                  },
                ]}
              >
                <Text style={[s.weekday, { color: selected ? t.accentText : t.muted }]}>
                  {dayNames[day].slice(0, 3)}
                </Text>
              </View>
              <Text style={[s.date, { color: selected ? t.ink : t.muted }]}>{date.getDate()}</Text>
              {today ? (
                <Text style={[s.todayText, { color: t.accentText }]}>today</Text>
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
  return (
    <View
      style={[s.reminder, { backgroundColor: t.fill, borderColor: t.line }, !on && s.off]}
      pointerEvents={on ? 'auto' : 'none'}
    >
      <View style={s.reminderHead}>
        <Icon name="bell" size={15} color={t.accentText} />
        <Text style={[s.reminderLabel, { color: t.accentText }]}>Remind me at</Text>
      </View>

      <View style={s.timeRow}>
        <View style={s.timeText}>
          <Text accessibilityLabel={`Reminder time ${time}`} style={[s.time, { color: t.ink }]}>
            {clock}
          </Text>
          <Text style={[s.partOfDay, { color: t.muted }]}>{partOfDay(schedule.hour)}</Text>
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
  preset: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center' },
  presetText: { fontSize: 13, fontWeight: '600' },
  calendar: { gap: 10 },
  calendarHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
  },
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
  },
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
  timeText: { flexGrow: 1, flexBasis: 132, minWidth: 132 },
  partOfDay: { fontSize: 14, lineHeight: 20 },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  time: {
    fontSize: 40,
    lineHeight: 48,
    fontWeight: '800',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  segments: { flexDirection: 'row', padding: 3, borderRadius: 14 },
  segment: {
    width: 48,
    minHeight: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 14, fontWeight: '800' },
  steppers: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stepper: {
    flex: 1,
    minWidth: 160,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 4,
    borderRadius: 22,
    borderWidth: 1,
  },
  stepperLabel: { fontSize: 13, fontWeight: '700' },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickTime: {
    flexGrow: 1,
    flexBasis: 80,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
