import { StatusBar, type StatusBarStyle } from 'expo-status-bar';
import React from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  TouchableWithoutFeedback,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';
import { YStack } from 'tamagui';
import { useFigma } from '@/shared/theme/useFigma';
import { AppHeader, type AppHeaderProps } from './AppHeader';
import { LoadingOverlay } from './LoadingOverlay';

export interface ScreenWrapperProps {
  children: React.ReactNode;
  /** Custom header node (takes priority over `headerProps`) */
  header?: React.ReactNode;
  /** Shorthand to render a sticky `AppHeader` above screen content */
  headerProps?: AppHeaderProps;
  /** Sticky footer pinned at the bottom (e.g. primary CTA bar) */
  footer?: React.ReactNode;
  /** Enable ScrollView wrapper (keep false when rendering FlatList/FlashList) */
  scrollable?: boolean;
  /** Center content vertically */
  centered?: boolean;
  /** Apply responsive horizontal & vertical page padding from Figma tokens */
  padded?: boolean;
  /** SafeArea edges to apply (e.g. ['top'] inside bottom tabs) */
  edges?: Edge[];
  /** Override screen background color */
  backgroundColor?: string;
  /** Override StatusBar style for this specific screen */
  statusBarStyle?: StatusBarStyle;
  /** Enable KeyboardAvoidingView (default: true) */
  keyboardAvoiding?: boolean;
  keyboardVerticalOffset?: number;
  /** Dismiss keyboard when tapping outside inputs (only when scrollable=false) */
  dismissKeyboardOnTap?: boolean;
  /** Pull-to-refresh support (when scrollable=true) */
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Built-in full-screen loading overlay */
  loading?: boolean;
  loadingMessage?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

const DEFAULT_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

export function ScreenWrapper({
  children,
  header,
  headerProps,
  footer,
  scrollable = false,
  centered = false,
  padded = true,
  edges = DEFAULT_EDGES,
  backgroundColor,
  statusBarStyle,
  keyboardAvoiding = true,
  keyboardVerticalOffset = 0,
  dismissKeyboardOnTap = false,
  refreshing = false,
  onRefresh,
  loading = false,
  loadingMessage,
  contentContainerStyle,
  testID,
}: ScreenWrapperProps) {
  const { color, spacing } = useFigma();
  const resolvedBg = backgroundColor ?? color.background;

  const renderedHeader = header ?? (headerProps ? <AppHeader {...headerProps} /> : null);

  const innerContent = (
    <YStack
      flex={1}
      padding={padded ? spacing.pagePadding : 0}
      gap={padded ? spacing.spaceGroup : 0}
      justifyContent={centered ? 'center' : 'flex-start'}
      style={contentContainerStyle}
    >
      {children}
    </YStack>
  );

  const body = scrollable ? (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={color.primary}
            colors={[color.primary]}
          />
        ) : undefined
      }
    >
      {innerContent}
    </ScrollView>
  ) : dismissKeyboardOnTap ? (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={{ flex: 1 }}>{innerContent}</View>
    </TouchableWithoutFeedback>
  ) : (
    innerContent
  );

  const mainArea = (
    <>
      {renderedHeader}
      <View style={{ flex: 1 }}>{body}</View>
      {footer ? (
        <YStack
          paddingHorizontal={spacing.pagePadding}
          paddingVertical="sm"
          borderTopWidth={1}
          borderTopColor="borderColor"
          backgroundColor="background"
        >
          {footer}
        </YStack>
      ) : null}
    </>
  );

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: resolvedBg }}>
      {statusBarStyle ? <StatusBar style={statusBarStyle} /> : null}
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        {keyboardAvoiding ? (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={keyboardVerticalOffset}
          >
            {mainArea}
          </KeyboardAvoidingView>
        ) : (
          mainArea
        )}
      </SafeAreaView>
      <LoadingOverlay visible={loading} message={loadingMessage} />
    </View>
  );
}
