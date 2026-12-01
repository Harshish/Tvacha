// [Hindi, English] greeting for the hour.
export const greeting = (hour: number): [string, string] =>
  hour >= 5 && hour < 12
    ? ['सुप्रभात', 'Good morning']
    : hour >= 12 && hour < 17
      ? ['नमस्ते', 'Good afternoon']
      : hour >= 17 && hour < 21
        ? ['शुभ संध्या', 'Good evening']
        : ['शुभ रात्रि', 'Good night'];

export const journalDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

export const progressSummary = (done: number, total: number) =>
  !total
    ? 'Nothing scheduled'
    : done >= total
      ? 'All done for today'
      : `${total - done} left today`;
