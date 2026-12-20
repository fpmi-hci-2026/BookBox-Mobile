import { StyleSheet } from 'react-native';
import { palette } from './styles';

const body = { color: palette.ink, fontFamily: 'Manrope', fontSize: 15 };
const bold = { ...body, fontFamily: 'Manrope-Bold' };
const display = { color: palette.deepDark, fontFamily: 'Source-Serif-Bold' };
const divider = { borderColor: palette.line, borderWidth: 1 };

export const shop = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, paddingHorizontal: 16,
    backgroundColor: palette.white, borderBottomWidth: 1, borderColor: palette.line },
  brand: { ...display, fontSize: 23 },
  title: { ...display, fontSize: 31 },
  content: { padding: 16, paddingBottom: 26, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' },
  panel: { ...divider, borderRadius: 12, padding: 15, gap: 12, backgroundColor: palette.white },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  line: { paddingBottom: 10, gap: 6, borderBottomWidth: 1, borderColor: palette.line },
  option: { ...divider, minHeight: 44, paddingHorizontal: 10, borderRadius: 8, justifyContent: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, columnGap: 8 },
  field: { gap: 4 },
  input: { ...body, ...divider, minHeight: 46, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderColor: '#798582' },
  label: bold,
  body,
  muted: { ...body, color: palette.muted },
  total: { ...bold, fontSize: 18 },
  success: { ...bold, color: palette.deepDark },
  cover: { backgroundColor: '#e9f0ef', width: 140, aspectRatio: 3 / 4, padding: 12, borderRadius: 10, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center' },
  coverText: { ...display, fontSize: 19, textAlign: 'center' },
  coverImage: { position: 'absolute', width: '100%', height: '100%' },
  tabs: { flexDirection: 'row', backgroundColor: palette.white, borderTopWidth: 1, borderColor: palette.line },
  tab: { flex: 1, minHeight: 48, minWidth: 44, padding: 4, justifyContent: 'center', alignItems: 'center' },
  activeTab: { backgroundColor: '#e9f0ef' },
  tabLabel: { ...bold, color: palette.deepDark, textAlign: 'center', fontSize: 12 },
  orderLink: { minHeight: 44, paddingVertical: 5, gap: 4, justifyContent: 'center' },
});
