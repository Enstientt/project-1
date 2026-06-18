import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Theme } from '@/constants/Theme';

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
  multiline?: boolean;
};

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Theme.textTertiary}
        keyboardType={keyboardType}
        multiline={multiline}
      />
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.primaryBtn, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}>
      <Text style={styles.primaryBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '500', color: Theme.textSecondary, marginBottom: 6 },
  input: {
    backgroundColor: Theme.backgroundSecondary,
    borderWidth: 0.5,
    borderColor: Theme.border,
    borderRadius: Theme.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Theme.text,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  primaryBtn: {
    backgroundColor: Theme.primary,
    padding: 12,
    borderRadius: Theme.radiusMd,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 15,
  },
  disabled: { opacity: 0.5 },
});
