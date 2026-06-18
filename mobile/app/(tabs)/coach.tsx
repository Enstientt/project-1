import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pill } from '@/components/ui/Card';
import { Theme } from '@/constants/Theme';
import { api, ChatMessage } from '@/lib/api';

export default function CoachScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getMessages();
      setMessages(data);
    } catch {
      setMessages([
        {
          id: '1',
          role: 'assistant',
          content:
            "👋 Hi! I'm your nutrition coach. Ask about meals, calories, or tell me to update your meal list.",
        },
      ]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;

    setInput('');
    setSending(true);
    const optimistic: ChatMessage = { id: Date.now().toString(), role: 'user', content: text };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const result = await api.sendMessage(text);
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-ai`, role: 'assistant', content: result.reply },
      ]);
      if (result.mealsUpdated) {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-note`,
            role: 'assistant',
            content: '✅ I updated your meal list for today. Check the Home tab!',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: 'assistant',
          content: 'Could not reach the coach API. Make sure the server is running.',
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>AI Nutrition Coach</Text>
        <Pill label="● Online" variant="green" />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}>
        <ScrollView
          ref={scrollRef}
          style={styles.chat}
          contentContainerStyle={{ paddingBottom: 12 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          {messages.map((m) => (
            <View
              key={m.id}
              style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              <Text style={[styles.bubbleText, m.role === 'user' && styles.userText]}>{m.content}</Text>
            </View>
          ))}
          {sending && <Text style={styles.typing}>AI is thinking…</Text>}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ask about nutrition…"
            placeholderTextColor={Theme.textTertiary}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable style={styles.sendBtn} onPress={send} disabled={sending}>
            {sending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Theme.backgroundSecondary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  title: { fontSize: 18, fontWeight: '500', color: Theme.text },
  chat: { flex: 1, paddingHorizontal: 16 },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 10,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Theme.primaryLight,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Theme.primary,
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 14, lineHeight: 21, color: '#085041' },
  userText: { color: '#fff' },
  typing: { fontSize: 13, color: Theme.primaryMuted, marginBottom: 8 },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Theme.background,
    borderTopWidth: 0.5,
    borderTopColor: Theme.borderLight,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: Theme.backgroundSecondary,
    borderWidth: 0.5,
    borderColor: Theme.border,
    borderRadius: Theme.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Theme.text,
  },
  sendBtn: {
    backgroundColor: Theme.primary,
    width: 40,
    height: 40,
    borderRadius: Theme.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
