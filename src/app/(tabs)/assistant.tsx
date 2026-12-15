import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChatMessage, useApp } from '@/context/AppContext';
import { FloatingCapsuleHeader, MAX_CONTENT_WIDTH } from '@/components/Header';
import { GlassView, TabSlideView } from '@/components/Glass';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_ICONS } from '@/components/AreaCard';
import { MiniSparkline } from '@/components/CrowdVisuals';
import { Icon, IconName, LogoMark, StatusBadge } from '@/components/ui';
import { Area, quietestOf, statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

const STARTER_CARDS: { prompt: string; title: string; subtitle: string; icon: IconName }[] = [
  {
    prompt: 'Quietest area now?',
    title: 'Quietest spot',
    subtitle: 'Find the calmest area',
    icon: 'spa',
  },
  {
    prompt: 'Food Court crowd?',
    title: 'Food Court wait',
    subtitle: 'Check seating & lines',
    icon: 'restaurant',
  },
  {
    prompt: 'Parking status?',
    title: 'Parking slots',
    subtitle: 'Lot & basement status',
    icon: 'local-parking',
  },
  {
    prompt: 'Best area for shopping?',
    title: 'Easy shopping',
    subtitle: 'Compare store traffic',
    icon: 'shopping-bag',
  },
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mentionedAreasIn(text: string, areas: Area[]): Area[] {
  const lower = text.toLowerCase();
  return areas
    .filter((a) => {
      if (lower.includes(a.name.toLowerCase())) return true;
      if (a.short && a.short.length >= 4) {
        const re = new RegExp(`\\b${escapeRegex(a.short)}\\b`, 'i');
        return re.test(text);
      }
      return false;
    })
    .slice(0, 2);
}

export default function AssistantScreen() {
  const {
    colors,
    chat,
    typing,
    sendChat,
    retryLastChat,
    clearChat,
    restoreChat,
    areas,
    pulse,
    plannedIds,
    togglePlanStop,
    aiConfigured,
    aiError,
    dismissAiError,
  } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<ChatMessage[] | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const prevChatCountRef = useRef(chat.length);
  const quietest = useMemo(() => quietestOf(areas), [areas]);
  const topClearance = Math.max(insets.top, 8) + 64;

  useEffect(() => {
    if (chat.length > prevChatCountRef.current || typing) {
      scrollRef.current?.scrollToEnd({ animated: true });
    }
    prevChatCountRef.current = chat.length;
  }, [chat.length, typing]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const askedSet = useMemo(
    () =>
      new Set(
        chat
          .filter((m) => m.sender === 'user')
          .map((m) => m.text.trim().toLowerCase()),
      ),
    [chat],
  );

  const remainingStarters = useMemo(
    () => STARTER_CARDS.filter((s) => !askedSet.has(s.prompt.toLowerCase())),
    [askedSet],
  );

  const hasConversation = chat.length > 0;

  const submit = (text: string) => {
    if (!text.trim()) return;
    setUndoSnapshot(null);
    sendChat(text);
    setDraft('');
  };

  const handleClear = () => {
    if (chat.length === 0) return;
    setUndoSnapshot(chat);
    clearChat();
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoSnapshot(null), 6000);
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    restoreChat(undoSnapshot);
    setUndoSnapshot(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  return (
    <TabSlideView>
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View
          style={{
            flex: 1,
            maxWidth: MAX_CONTENT_WIDTH,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {/* Undo Clear Banner */}
          {undoSnapshot ? (
            <View
              style={{
                marginTop: topClearance,
                marginHorizontal: space.lg,
                marginBottom: space.xs,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space.md,
                paddingVertical: space.sm,
                borderRadius: radius.md,
                backgroundColor: colors.primaryContainer,
              }}
            >
              <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onPrimaryContainer }}>
                Conversation cleared
              </Text>
              <Pressable onPress={handleUndo} accessibilityRole="button" hitSlop={8}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.primary }}>
                  Undo
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* Seamless Canvas Message Stream */}
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: space.lg,
              paddingTop: undoSnapshot ? space.xs : topClearance,
              paddingBottom: space.lg,
              gap: space.md,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Clean 2x2 Interactive Starter Grid on fresh thread */}
            {!hasConversation ? (
              <View style={{ gap: space.sm, paddingTop: space.sm }}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12.5, color: colors.onSurfaceVariant }}>
                  Quick questions
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {STARTER_CARDS.map((item) => (
                    <GlassView
                      key={item.prompt}
                      variant="surface"
                      borderRadius={radius.lg}
                      style={{
                        flexBasis: '48%',
                        flexGrow: 1,
                        minWidth: 150,
                      }}
                    >
                      <Pressable
                        onPress={() => submit(item.prompt)}
                        accessibilityRole="button"
                        style={({ pressed }) => ({
                          padding: space.md,
                          gap: 6,
                          opacity: pressed ? 0.78 : 1,
                        })}
                      >
                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 10,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: colors.primaryContainer,
                          }}
                        >
                          <Icon name={item.icon} size={17} color={colors.onPrimaryContainer} />
                        </View>
                        <View>
                          <Text style={{ fontFamily: font.display, fontSize: 14, color: colors.onSurface }}>
                            {item.title}
                          </Text>
                          <Text style={{ fontFamily: font.body, fontSize: 11.5, color: colors.onSurfaceVariant, marginTop: 1 }}>
                            {item.subtitle}
                          </Text>
                        </View>
                      </Pressable>
                    </GlassView>
                  ))}
                </View>
              </View>
            ) : (
              chat.map((message) => {
                const isUser = message.sender === 'user';
                const linkedAreas = !isUser ? mentionedAreasIn(message.text, areas) : [];
                return (
                  <View key={message.id} style={{ alignItems: isUser ? 'flex-end' : 'flex-start', gap: 6 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-end',
                        gap: 8,
                        maxWidth: isUser ? '84%' : '94%',
                      }}
                    >
                      {!isUser ? <LogoMark size={24} /> : null}
                      {isUser ? (
                        <View
                          style={{
                            flexShrink: 1,
                            paddingHorizontal: 14,
                            paddingVertical: 11,
                            borderRadius: radius.lg,
                            borderBottomRightRadius: 4,
                            backgroundColor: colors.primary,
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: font.body,
                              fontSize: 14,
                              lineHeight: 20,
                              color: colors.onPrimary,
                            }}
                          >
                            {message.text}
                          </Text>
                        </View>
                      ) : (
                        <GlassView
                          variant="surface"
                          borderRadius={radius.lg}
                          style={{
                            flexShrink: 1,
                            borderBottomLeftRadius: 4,
                            paddingHorizontal: 14,
                            paddingVertical: 11,
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: font.body,
                              fontSize: 14,
                              lineHeight: 20,
                              color: colors.onSurface,
                            }}
                          >
                            {message.text}
                          </Text>
                        </GlassView>
                      )}
                    </View>

                    {linkedAreas.length > 0 ? (
                      <View style={{ width: '92%', paddingLeft: 32, gap: space.xs }}>
                        {linkedAreas.map((area) => {
                          const tone = statusTone(area.capacity);
                          const inPlan = plannedIds.includes(area.id);
                          const barColor =
                            tone === 'closed'
                              ? colors.outline
                              : tone === 'error'
                                ? colors.error
                                : tone === 'tertiary'
                                  ? colors.tertiary
                                  : colors.secondary;
                          return (
                            <GlassView
                              key={area.id}
                              variant="surface"
                              borderRadius={radius.lg}
                              style={{
                                padding: space.md,
                                gap: 6,
                              }}
                            >
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
                                <Pressable
                                  onPress={() =>
                                    router.push({ pathname: '/area/[id]', params: { id: area.id } })
                                  }
                                  accessibilityRole="button"
                                  accessibilityLabel={`Open ${area.name}, ${area.capacity}%`}
                                  style={({ pressed }) => ({
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: space.sm,
                                    flex: 1,
                                    opacity: pressed ? 0.72 : 1,
                                  })}
                                >
                                  <View
                                    style={{
                                      width: 32,
                                      height: 32,
                                      borderRadius: 10,
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      backgroundColor: colors.primaryContainer,
                                    }}
                                  >
                                    <Icon
                                      name={CATEGORY_ICONS[area.category] ?? 'apartment'}
                                      size={17}
                                      color={colors.onPrimaryContainer}
                                    />
                                  </View>
                                  <View style={{ flex: 1 }}>
                                    <Text style={{ fontFamily: font.display, fontSize: 14, color: colors.onSurface }} numberOfLines={1}>
                                      {area.name}
                                    </Text>
                                    <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }} numberOfLines={1}>
                                      {area.capacity === 0 ? 'Closed' : `~${area.waitMins ?? 0}m wait`} · {area.capacity}%
                                    </Text>
                                  </View>
                                </Pressable>

                                <Pressable
                                  onPress={() => togglePlanStop(area.id)}
                                  accessibilityRole="button"
                                  hitSlop={6}
                                  style={({ pressed }) => ({
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 4,
                                    minHeight: 32,
                                    paddingHorizontal: 10,
                                    borderRadius: radius.full,
                                    backgroundColor: inPlan ? colors.secondaryContainer : colors.primaryContainer,
                                    opacity: pressed ? 0.75 : 1,
                                  })}
                                >
                                  <Icon
                                    name={inPlan ? 'check' : 'add'}
                                    size={14}
                                    color={inPlan ? colors.onSecondaryContainer : colors.onPrimaryContainer}
                                  />
                                  <Text
                                    style={{
                                      fontFamily: font.bodyBold,
                                      fontSize: 11.5,
                                      color: inPlan ? colors.onSecondaryContainer : colors.onPrimaryContainer,
                                    }}
                                  >
                                    {inPlan ? 'Planned' : 'Plan'}
                                  </Text>
                                </Pressable>
                              </View>
                              <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden' }}>
                                <View style={{ width: `${area.capacity}%`, height: '100%', borderRadius: 2, backgroundColor: barColor }} />
                              </View>
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs }}>
                                <StatusBadge tone={tone} label={statusLabel(area.capacity)} trendDelta={area.trendDelta} small />
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                  <MiniSparkline series={area.hourly6h} color={barColor} width={40} height={16} idSuffix={`ai-${message.id}-${area.id}`} />
                                  <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
                                    {area.nextQuietWindow ?? area.quietWindow}
                                  </Text>
                                </View>
                              </View>
                            </GlassView>
                          );
                        })}
                      </View>
                    ) : null}

                    <Text
                      style={{
                        fontFamily: font.mono,
                        fontSize: 10.5,
                        color: colors.outline,
                        paddingLeft: isUser ? 0 : 32,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {message.time}
                    </Text>
                  </View>
                );
              })
            )}

            {typing ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <LogoMark size={24} />
                <GlassView
                  variant="surface"
                  borderRadius={radius.lg}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                  }}
                >
                  <Text style={{ fontFamily: font.body, fontSize: 13, color: colors.onSurfaceVariant }}>
                    Thinking…
                  </Text>
                </GlassView>
              </View>
            ) : null}

            {aiError && !typing ? (
              <View
                style={{
                  marginLeft: hasConversation ? 32 : 0,
                  padding: space.md,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: colors.error,
                  backgroundColor: colors.errorContainer,
                  gap: space.sm,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
                  <Icon name="error-outline" size={18} color={colors.onErrorContainer} style={{ marginTop: 1 }} />
                  <Text
                    style={{
                      flex: 1,
                      fontFamily: font.body,
                      fontSize: 13,
                      lineHeight: 18,
                      color: colors.onErrorContainer,
                    }}
                  >
                    {aiError}
                  </Text>
                  <Pressable
                    onPress={dismissAiError}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss error"
                    hitSlop={8}
                  >
                    <Icon name="close" size={16} color={colors.onErrorContainer} />
                  </Pressable>
                </View>
                {hasConversation ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                    <Pressable
                      onPress={retryLastChat}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        paddingHorizontal: 14,
                        paddingVertical: 7,
                        borderRadius: radius.full,
                        backgroundColor: colors.error,
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <Icon name="refresh" size={15} color={colors.onError} />
                      <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onError }}>
                        Retry
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          {/* Compact Follow-up Chips (only when chatting) */}
          {!keyboardVisible && hasConversation && remainingStarters.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{
                paddingHorizontal: space.lg,
                paddingBottom: space.xs,
                gap: space.xs,
              }}
            >
              {remainingStarters.map((item) => (
                <GlassView key={item.prompt} variant="pill" borderRadius={radius.full}>
                  <Pressable
                    onPress={() => submit(item.prompt)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Icon name={item.icon} size={13} color={colors.primary} />
                    <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>
                      {item.title}
                    </Text>
                  </Pressable>
                </GlassView>
              ))}
            </ScrollView>
          ) : null}

          {/* Frosted Glass Floating Pill Input Composer */}
          <View
            style={{
              paddingHorizontal: space.lg,
              paddingTop: space.xs,
              paddingBottom: keyboardVisible ? space.sm : 96,
            }}
          >
            <GlassView variant="surface" borderRadius={radius.full}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.xs,
                  paddingLeft: space.md,
                  paddingRight: 5,
                  paddingVertical: 5,
                }}
              >
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={() => submit(draft)}
                  maxLength={300}
                  placeholder="Ask about any area, plan, or parking..."
                  placeholderTextColor={colors.onSurfacePlaceholder}
                  accessibilityLabel="Ask Crowd AI"
                  returnKeyType="send"
                  style={{
                    flex: 1,
                    minHeight: 38,
                    fontFamily: font.body,
                    fontSize: 14,
                    color: colors.onSurface,
                    paddingVertical: 6,
                  }}
                />
                <Pressable
                  onPress={() => submit(draft)}
                  accessibilityRole="button"
                  accessibilityLabel="Send message"
                  style={({ pressed }) => ({
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primary,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Icon name="send" size={18} color={colors.onPrimary} />
                </Pressable>
              </View>
            </GlassView>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Centered Floating Apple Frosted Bar Capsule Header */}
      <FloatingCapsuleHeader
        title="Crowd AI"
        showBrand
        subtitle={
          !aiConfigured
            ? 'AI key not configured'
            : pulse.capacity === 0
              ? 'Live AI · Opens 10 AM'
              : `${pulse.capacity}% · Calmest: ${quietest.short ?? quietest.name}`
        }
        hidePreviewPill
        sideClearance={54}
        left={
          <GlassView variant="dock" borderRadius={radius.full}>
            <Pressable
              onPress={handleClear}
              disabled={!hasConversation}
              accessibilityRole="button"
              accessibilityLabel="Clear conversation"
              style={({ pressed }) => ({
                width: 38,
                height: 38,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: !hasConversation ? 0.35 : pressed ? 0.65 : 1,
              })}
            >
              <Icon name="refresh" size={18} color={colors.onSurface} />
            </Pressable>
          </GlassView>
        }
      />
    </View>
    </TabSlideView>
  );
}
