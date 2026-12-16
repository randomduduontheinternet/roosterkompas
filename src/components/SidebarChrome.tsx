import { Ionicons } from '@expo/vector-icons';
import {
  router,
  useLocalSearchParams,
  usePathname,
} from 'expo-router';
import { useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { useAppStore } from '@/store/useAppStore';

const SIDEBAR_BLUE = '#0084E3';
const SIDEBAR_BLUE_DARK = '#0073C6';
const SIDEBAR_NAVY = '#005A9E';
const ORANGE = '#FF6B00';

type SidebarProps = {
  onNavigate?: () => void;
  showClose?: boolean;
};

type NavItemProps = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  active?: boolean;
  onPress: () => void;
  indent?: boolean;
  chevron?: 'up' | 'down';
};

function NavItem({
  label,
  icon,
  active = false,
  onPress,
  indent = false,
  chevron,
}: NavItemProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.navItem,
        indent && styles.navItemIndent,
        active && styles.navItemActive,
        pressed && styles.navItemPressed,
      ]}
    >
      <Ionicons
        name={icon}
        size={indent ? 17 : 20}
        color={active ? '#FFFFFF' : 'rgba(255,255,255,0.82)'}
      />
      <AppText
        style={[
          styles.navLabel,
          indent && styles.navLabelIndent,
          active && styles.navLabelActive,
        ]}
        numberOfLines={1}
      >
        {label}
      </AppText>
      {chevron ? (
        <Ionicons
          name={chevron === 'up' ? 'chevron-up' : 'chevron-down'}
          size={15}
          color="rgba(255,255,255,0.7)"
        />
      ) : null}
    </Pressable>
  );
}

export function Sidebar({ onNavigate, showClose = false }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ tab?: string }>();
  const setDrawerOpen = useAppStore((state) => state.setDrawerOpen);
  const [eloOpen, setEloOpen] = useState(pathname === '/elo');

  const close = () => {
    setDrawerOpen(false);
    onNavigate?.();
  };

  const navigate = (path: '/' | '/rooster' | '/cijfers' | '/overig') => {
    close();
    router.navigate(path);
  };

  const openElo = (tab: 'opdrachten' | 'studiewijzers') => {
    close();
    router.navigate({
      pathname: '/elo',
      params: { tab },
    });
  };

  const activeTab = params.tab === 'studiewijzers' ? 'studiewijzers' : 'opdrachten';

  return (
    <View
      style={[
        styles.sidebar,
        {
          paddingTop: insets.top + 18,
          paddingBottom: Math.max(insets.bottom, 14),
          width: '100%',
        },
      ]}
    >
      <View style={styles.brandRow}>
        <View style={styles.brandTextBlock}>
          <View style={styles.logoRow}>
            <AppText style={styles.logoText}>Roosterkompas</AppText>
            <View style={styles.logoDot} />
          </View>
          <AppText style={styles.brandSub}>rooster · huiswerk · cijfers</AppText>
        </View>
        {showClose ? (
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Sluit menu"
            hitSlop={10}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={21} color="#FFFFFF" />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.navList}>
        <NavItem
          label="Vandaag"
          icon="today-outline"
          active={pathname === '/' || pathname === '/index'}
          onPress={() => navigate('/')}
        />
        <NavItem
          label="Agenda"
          icon="calendar-outline"
          active={pathname === '/rooster'}
          onPress={() => navigate('/rooster')}
        />
        <NavItem
          label="Cijfers"
          icon="stats-chart-outline"
          active={pathname === '/cijfers'}
          onPress={() => navigate('/cijfers')}
        />
        <NavItem
          label="ELO"
          icon="school-outline"
          active={pathname === '/elo'}
          chevron={eloOpen ? 'up' : 'down'}
          onPress={() => {
            setEloOpen((open) => !open);
            if (pathname !== '/elo') {
              openElo(activeTab);
            }
          }}
        />
        {eloOpen ? (
          <View style={styles.subList}>
            <NavItem
              label="Opdrachten / Huiswerk"
              icon="checkbox-outline"
              indent
              active={pathname === '/elo' && activeTab === 'opdrachten'}
              onPress={() => openElo('opdrachten')}
            />
            <NavItem
              label="Studiewijzers / Toetsen"
              icon="reader-outline"
              indent
              active={pathname === '/elo' && activeTab === 'studiewijzers'}
              onPress={() => openElo('studiewijzers')}
            />
            <NavItem
              label="Al het huiswerk"
              icon="list-outline"
              indent
              active={pathname === '/huiswerk'}
              onPress={() => {
                close();
                router.navigate('/huiswerk');
              }}
            />
          </View>
        ) : null}
        <NavItem
          label="Leermiddelen / Overig"
          icon="library-outline"
          active={pathname === '/overig'}
          onPress={() => navigate('/overig')}
        />
      </View>

      <View style={styles.sidebarFooter}>
        <View style={styles.divider} />
        <NavItem
          label="Instellingen"
          icon="settings-outline"
          active={pathname === '/instellingen'}
          onPress={() => {
            close();
            router.navigate('/instellingen');
          }}
        />
        <View style={styles.footerNote}>
          <Ionicons name="shield-checkmark-outline" size={14} color="rgba(255,255,255,0.62)" />
          <AppText style={styles.footerText}>Lokaal & veilig</AppText>
        </View>
      </View>
    </View>
  );
}

export function Drawer() {
  const open = useAppStore((state) => state.drawerOpen);
  const setDrawerOpen = useAppStore((state) => state.setDrawerOpen);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => setDrawerOpen(false)}
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setDrawerOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Sluit menu"
        />
        <View
          style={[
            styles.drawer,
            {
              paddingLeft: insets.left,
              width: 288 + insets.left,
            },
          ]}
        >
          <Sidebar showClose />
        </View>
      </View>
    </Modal>
  );
}

function EdgeSwipe() {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          gesture.dx > 10 && Math.abs(gesture.dy) < 28,
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dx > 48) {
            useAppStore.getState().setDrawerOpen(true);
          }
        },
      }),
    [],
  );

  return <View style={styles.edge} {...panResponder.panHandlers} />;
}

/** Klassieke zijbalk: vast op brede schermen, uitklapbaar op de telefoon. */
export function SidebarChrome({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const interfaceStyle = useAppStore((state) => state.interfaceStyle);
  const docked = width >= 768;
  const hideChrome =
    interfaceStyle !== 'classic' ||
    pathname === '/inloggen' ||
    pathname === '/plan';

  if (hideChrome) return <>{children}</>;

  return (
    <View style={styles.chromeRoot}>
      {docked ? (
        <View style={styles.dockedSidebar}>
          <Sidebar />
        </View>
      ) : null}
      <View style={styles.chromeContent}>
        {children}
        {!docked ? (
          <>
            <Drawer />
            <EdgeSwipe />
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chromeRoot: { flex: 1, flexDirection: 'row' },
  chromeContent: { flex: 1 },
  dockedSidebar: { width: 276 },
  sidebar: {
    flex: 1,
    backgroundColor: SIDEBAR_BLUE,
    paddingHorizontal: 14,
  },
  drawer: {
    height: '100%',
    backgroundColor: SIDEBAR_BLUE,
  },
  modalRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(3, 18, 34, 0.48)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
  },
  brandTextBlock: { flex: 1, gap: 1 },
  logoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 3 },
  logoText: {
    color: '#FFFFFF',
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  logoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: ORANGE,
    marginTop: 4,
  },
  brandSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  pressed: { opacity: 0.7 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginVertical: 16,
  },
  navList: { gap: 3 },
  navItem: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  navItemIndent: {
    minHeight: 38,
    paddingLeft: 36,
    paddingRight: 10,
    borderRadius: 8,
  },
  navItemActive: { backgroundColor: SIDEBAR_BLUE_DARK },
  navItemPressed: { backgroundColor: SIDEBAR_NAVY },
  navLabel: {
    flex: 1,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    fontWeight: '600',
  },
  navLabelIndent: { fontSize: 12.5 },
  navLabelActive: { color: '#FFFFFF', fontWeight: '800' },
  subList: { gap: 2, marginBottom: 3 },
  sidebarFooter: { marginTop: 'auto' },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  footerText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 10.5,
    fontWeight: '600',
  },
  edge: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 40,
  },
});
