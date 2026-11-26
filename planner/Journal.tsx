import { useContext, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colors, DisplayFace, midnight, navy, paper, white } from './brand';
import { Reveal } from './motion';
import { Button, Heading, Label, Row } from './ui';

export const tabs = { today: 'Today', routines: 'Routines', recipes: 'Recipes', shopping: 'Shopping', history: 'History' } as const;
export type Tab = keyof typeof tabs;

export function Masthead({ active, back, open, saving }: { active?: Tab; back: () => void; open: (tab: Tab) => void; saving: boolean }) {
  return <View style={s.header}>
    <Image accessible accessibilityRole="image" accessibilityLabel="Tvacha" resizeMode="contain"
      source={require('./assets/brand/tvacha-logo.png')} style={{ width: 164, height: 40 }} />
    <View style={s.nav}>{active ? (Object.keys(tabs) as Tab[]).map(tab => <Button key={tab} label={tabs[tab]} nav
      selected={active === tab} disabled={saving} onPress={() => open(tab)} />) : <>
      <Button label="Back" nav disabled={saving} onPress={back} /><Button nav label="Today" disabled={saving} onPress={() => open('today')} /></>}</View>
  </View>;
}

const botanicalStudy = require('./assets/botanical-study.png');

export function ChapterTitle({ title, folio }: { title: string; folio: string }) {
  const fontFamily = useContext(DisplayFace);
  return <View style={s.chapter}><View style={{ flex: 1, gap: 6 }}><Text style={s.kicker}>FIELD NOTES　/　{folio}</Text>
    <Text accessibilityRole="header" style={{ fontFamily, fontSize: 34, color: paper }}>{title}</Text></View>
    <Image accessible={false} source={botanicalStudy} resizeMode="contain" style={{ width: '30%', maxWidth: 180, height: 90 }} />
  </View>;
}

export function Journal({ now, schedule, create, open, recipeCount, shoppingCount }: {
  now: Date; schedule: ReactNode; create: () => void; open: (tab: Tab) => void; recipeCount: number; shoppingCount: number;
}) {
  const wide = useWindowDimensions().width >= 760;
  const fontFamily = useContext(DisplayFace);
  return <>
    <View style={[s.hero, wide && [s.horizontal, { padding: 36 }]]}>
      <View style={[s.intro, wide && { flex: 1 }]}>
        <Row><Text style={{ fontFamily, fontSize: 23, color: paper }}>त्वच्</Text><Text style={s.kicker}>SKIN　/　THE SKINCARE PLANNER</Text></Row>
        <Text accessibilityRole="header" style={[s.title, { fontFamily }, wide && { fontSize: 86, lineHeight: 100 }]}>The daily{'\n'}ritual.</Text>
        <Text style={s.heroCopy}>Your skincare routines, recipes, and little reminders in one place.</Text>
        <Row><Button label="Create my routine" onPress={create} /></Row>
      </View>
      <View style={[s.plate, wide && { flex: 1 }]}><Reveal delay={70}>
        <Image accessible={false} resizeMode="contain" source={botanicalStudy}
          style={{ width: '100%', height: wide ? 288 : 176 }} />
      </Reveal><Text style={s.caption}>I. TULSI　 ·　 II. AMLA　 ·　 III. TURMERIC</Text></View>
    </View>
    <View style={[s.sections, wide && s.horizontal]}>
      <View style={[s.panel, wide && { flex: 1.35 }]}><Label>01　/　Agenda</Label><Heading>Today's schedule</Heading>
        <Text style={[s.dateline, { fontFamily }]}>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        <View style={s.entries}>{schedule}</View>
      </View>
      <View style={[s.panel, wide && { flex: 1 }]}><Label>02　/　Collection</Label><Heading>Your notebook</Heading>
        <IndexLink title="Recipe box" detail={`${recipeCount} personal ${recipeCount === 1 ? 'recipe' : 'recipes'}`} onPress={() => open('recipes')} />
        <IndexLink title="Shopping list" detail={`${shoppingCount} left to pick up`} onPress={() => open('shopping')} />
      </View>
    </View>
  </>;
}
function IndexLink({ title, detail, onPress }: { title: string; detail: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
    style={({ pressed }) => [s.link, pressed && { opacity: 0.7 }]}><View style={{ flex: 1 }}>
      <Text style={s.linkTitle}>{title}</Text><Text style={s.detail}>{detail}</Text></View><Text style={s.arrow}>↗</Text></Pressable>;
}
const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12,
    paddingBottom: 16, borderBottomWidth: 1, borderColor: navy },
  nav: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: white, padding: 3, borderWidth: 1, borderColor: '#d5d7df', borderRadius: 26, maxWidth: '100%' },
  chapter: { flexDirection: 'row', alignItems: 'center', backgroundColor: midnight, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  hero: { alignItems: 'stretch', padding: 20, gap: 16, backgroundColor: midnight, borderRadius: 8 },
  kicker: { fontSize: 12, lineHeight: 18, fontWeight: '600', letterSpacing: 1.4, color: paper },
  heroCopy: { color: paper, fontSize: 16, lineHeight: 24, maxWidth: 350 }, horizontal: { flexDirection: 'row' },
  intro: { gap: 16, justifyContent: 'center' }, title: { color: paper, letterSpacing: -1, fontSize: 60, lineHeight: 72 },
  plate: { justifyContent: 'center' }, caption: { fontSize: 11, lineHeight: 18, letterSpacing: 1.3, color: paper, textAlign: 'center' },
  sections: { gap: 16 }, panel: { gap: 8, borderRadius: 8, borderTopWidth: 2, borderColor: navy, backgroundColor: white, padding: 20 },
  dateline: { color: navy, fontSize: 16 }, entries: { borderTopWidth: 1, borderColor: '#dadce0', marginTop: 8, paddingTop: 16, gap: 8 },
  link: { flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderColor: '#dadce0', paddingVertical: 10 },
  linkTitle: { color: navy, fontSize: 19, fontWeight: '600' }, detail: { color: '#50596d', marginTop: 4, fontSize: 14 },
  arrow: { borderWidth: 1, borderColor: colors['burnt-orange'], color: navy, width: 32, height: 32, borderRadius: 16, textAlign: 'center', lineHeight: 29, fontSize: 18 },
});
