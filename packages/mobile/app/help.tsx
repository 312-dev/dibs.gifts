/**
 * Help & Support Screen - FAQ and support options
 */

import { Stack } from 'expo-router';
import { StyleSheet, ScrollView, Pressable, Linking, View as RNView } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Divider } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

const FAQ_ITEMS = [
  {
    question: 'How do I create a wishlist?',
    answer:
      'Tap the "Create Wishlist" button on the home screen or go to your profile and select "Create Wishlist". Give it a name and start adding items!',
  },
  {
    question: 'What is a "dib"?',
    answer:
      'A dib is when you claim an item from someone\'s wishlist, indicating you plan to get it for them. Other group members will see the item is dibbed but the wishlist owner won\'t know who dibbed it.',
  },
  {
    question: 'How do I join a group?',
    answer:
      'You can join a group by entering an invite code (tap "Join Group" from the Groups tab) or by clicking an invite link shared with you.',
  },
  {
    question: 'Can I share my wishlist publicly?',
    answer:
      'Yes! When creating or editing a wishlist, you can make it public. Public wishlists can be shared with anyone via a link.',
  },
  {
    question: 'How do I invite people to my group?',
    answer:
      'Open your group, tap the invite button in the top right, and share the invite link or code with friends and family.',
  },
];

export default function HelpScreen() {
  const colors = useThemeColors();

  const openHelpCenter = async () => {
    await WebBrowser.openBrowserAsync('https://dibgifts.com/help');
  };

  const contactSupport = () => {
    Linking.openURL('mailto:support@dibgifts.com?subject=Dibgifts Mobile App Support');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Help & Support' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        {/* Quick Actions */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>Quick Actions</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Pressable style={styles.actionRow} onPress={openHelpCenter}>
              <RNView style={[styles.actionIcon, { backgroundColor: colors.primary + '15' }]}>
                <Icon name="book" size="md" customColor={colors.primary} />
              </RNView>
              <RNView style={styles.actionContent}>
                <Text variant="body" weight="medium">Help Center</Text>
                <Text variant="caption" color="muted">
                  Browse guides, tutorials, and documentation
                </Text>
              </RNView>
              <Icon name="chevron-right" size="xs" color="muted" />
            </Pressable>

            <Divider style={styles.divider} />

            <Pressable style={styles.actionRow} onPress={contactSupport}>
              <RNView style={[styles.actionIcon, { backgroundColor: '#22c55e15' }]}>
                <Icon name="envelope" size="md" customColor="#22c55e" />
              </RNView>
              <RNView style={styles.actionContent}>
                <Text variant="body" weight="medium">Contact Support</Text>
                <Text variant="caption" color="muted">Get help from our team</Text>
              </RNView>
              <Icon name="external-link" size="xs" color="muted" />
            </Pressable>
          </RNView>
        </RNView>

        {/* FAQ Section */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {FAQ_ITEMS.map((item, index) => (
              <RNView key={index}>
                {index > 0 && <Divider style={styles.divider} />}
                <RNView style={styles.faqItem}>
                  <Text variant="body" weight="semibold" style={styles.faqQuestion}>
                    {item.question}
                  </Text>
                  <Text variant="caption" color="muted" style={styles.faqAnswer}>
                    {item.answer}
                  </Text>
                </RNView>
              </RNView>
            ))}
          </RNView>
        </RNView>

        {/* App Info */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>About</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <RNView style={styles.infoRow}>
              <Text variant="body">App Version</Text>
              <Text variant="body" color="muted">1.0.0</Text>
            </RNView>

            <Divider style={styles.divider} />

            <Pressable
              style={styles.infoRow}
              onPress={() => Linking.openURL('https://dibgifts.com/privacy')}
            >
              <Text variant="body">Privacy Policy</Text>
              <Icon name="external-link" size="xs" color="muted" />
            </Pressable>

            <Divider style={styles.divider} />

            <Pressable
              style={styles.infoRow}
              onPress={() => Linking.openURL('https://dibgifts.com/terms')}
            >
              <Text variant="body">Terms of Service</Text>
              <Icon name="external-link" size="xs" color="muted" />
            </Pressable>
          </RNView>
        </RNView>

        {/* Footer */}
        <RNView style={styles.footer}>
          <Text variant="caption" color="muted">
            Need more help? Visit dibgifts.com/help
          </Text>
        </RNView>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[2],
    marginLeft: spacing[1],
  },
  card: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  actionContent: {
    flex: 1,
    gap: spacing[0.5],
  },
  divider: {
    marginHorizontal: spacing[3.5],
  },
  faqItem: {
    padding: spacing[3.5],
    gap: spacing[1.5],
  },
  faqQuestion: {
    lineHeight: 22,
  },
  faqAnswer: {
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3.5],
  },
  footer: {
    alignItems: 'center',
    paddingTop: spacing[2],
  },
});
