import { Stack } from 'expo-router';
import { StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Text, View } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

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
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const openHelpCenter = async () => {
    await WebBrowser.openBrowserAsync('https://dibgifts.com/help');
  };

  const contactSupport = () => {
    Linking.openURL('mailto:support@dibgifts.com?subject=Dibgifts Mobile App Support');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Help & Support' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <TouchableOpacity style={styles.actionRow} onPress={openHelpCenter}>
              <View style={[styles.actionIcon, { backgroundColor: colors.tint + '15' }]}>
                <FontAwesome name="book" size={20} color={colors.tint} />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>Help Center</Text>
                <Text style={styles.actionDescription}>
                  Browse guides, tutorials, and documentation
                </Text>
              </View>
              <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.text + '10' }]} />

            <TouchableOpacity style={styles.actionRow} onPress={contactSupport}>
              <View style={[styles.actionIcon, { backgroundColor: '#22c55e15' }]}>
                <FontAwesome name="envelope" size={20} color="#22c55e" />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>Contact Support</Text>
                <Text style={styles.actionDescription}>Get help from our team</Text>
              </View>
              <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* FAQ Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            {FAQ_ITEMS.map((item, index) => (
              <View key={index}>
                {index > 0 && (
                  <View style={[styles.divider, { backgroundColor: colors.text + '10' }]} />
                )}
                <View style={styles.faqItem}>
                  <Text style={styles.faqQuestion}>{item.question}</Text>
                  <Text style={styles.faqAnswer}>{item.answer}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>App Version</Text>
              <Text style={[styles.infoValue, { color: colors.text + '60' }]}>1.0.0</Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.text + '10' }]} />

            <TouchableOpacity
              style={styles.infoRow}
              onPress={() => Linking.openURL('https://dibgifts.com/privacy')}
            >
              <Text style={styles.infoLabel}>Privacy Policy</Text>
              <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.text + '10' }]} />

            <TouchableOpacity
              style={styles.infoRow}
              onPress={() => Linking.openURL('https://dibgifts.com/terms')}
            >
              <Text style={styles.infoLabel}>Terms of Service</Text>
              <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.text + '40' }]}>
            Need more help? Visit dibgifts.com/help
          </Text>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    opacity: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 13,
    opacity: 0.6,
  },
  divider: {
    height: 1,
    marginHorizontal: 14,
  },
  faqItem: {
    padding: 14,
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  faqAnswer: {
    fontSize: 14,
    opacity: 0.7,
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  infoLabel: {
    fontSize: 16,
  },
  infoValue: {
    fontSize: 16,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 8,
  },
  footerText: {
    fontSize: 12,
  },
});
