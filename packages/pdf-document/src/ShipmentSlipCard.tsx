import React from 'react';
import { View, Text, Image, StyleSheet } from '@react-pdf/renderer';
import { BOOKIFY_PDF_THEME } from './theme.js';
import { VintageBorderFrame } from './VintageBorderFrame.js';
import {
  CustomerSafeSlipData,
  buildShipmentSpecRows,
  formatBookingIstDateTime,
  formatDisplayValue,
  formatSentenceCaseEnum,
  isDisplayableValue,
} from './dataContract.js';

export interface ShipmentSlipCardProps {
  slip: CustomerSafeSlipData;
  compact?: boolean;
  isHi?: boolean;
  businessLogoSrc?: string;
  bookifyLogoSrc?: string;
  /** Optional explicit outer card dimensions in pt for repeating SVG motif calculation */
  cardWidthPt?: number;
  cardHeightPt?: number;
  /** Optional decorative border overlay/wrapper node */
  renderBorder?: (dims: { paddingPt: number }) => React.ReactNode;
}

const C = BOOKIFY_PDF_THEME.colors;

function hasDevanagariOrRupee(text: string): boolean {
  return /[\u0900-\u097F\u20B9]/.test(text);
}

/**
 * Picks BookifyDevanagari when Devanagari glyphs or ₹ (U+20B9) are present, else BookifySans/Mono.
 */
function pickFont(text: string, fallback: 'BookifySans' | 'BookifyMono' = 'BookifySans'): string {
  return hasDevanagariOrRupee(text) ? 'BookifyDevanagari' : fallback;
}

export function ShipmentSlipCard({
  slip,
  compact = false,
  isHi = false,
  businessLogoSrc,
  bookifyLogoSrc,
  cardWidthPt,
  cardHeightPt,
  renderBorder,
}: ShipmentSlipCardProps) {
  const s = compact ? 0.72 : 1;
  const { day, date, time, dateTime } = formatBookingIstDateTime(slip);
  const bizName = slip.senderBusiness?.businessName?.trim() || '';
  const hasBizName = isDisplayableValue(bizName);
  const safeBizLogoSrc =
    businessLogoSrc && !businessLogoSrc.trim().toLowerCase().startsWith('data:image/webp')
      ? businessLogoSrc.trim()
      : '';
  const safeBookifyLogoSrc =
    bookifyLogoSrc && !bookifyLogoSrc.trim().toLowerCase().startsWith('data:image/webp')
      ? bookifyLogoSrc.trim()
      : '';
  const hasBizLogo = isDisplayableValue(safeBizLogoSrc);

  const sec1Fields = slip.customFields.filter((f) => f.section === 1);
  const sec2Fields = slip.customFields.filter((f) => f.section === 2);
  const specRows = buildShipmentSpecRows(slip, isHi);

  const borderThickness = compact ? 14 : 20;
  const resolvedWidthPt = cardWidthPt ?? (compact ? 269.29 : 444);
  const resolvedHeightPt = cardHeightPt ?? (compact ? 360 : 340);

  const styles = StyleSheet.create({
    card: {
      position: 'relative',
      backgroundColor: C.surface,
      paddingHorizontal: borderThickness + (compact ? 5 : 8),
      paddingVertical: borderThickness + (compact ? 4 : 7),
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottomWidth: 0.75,
      borderBottomColor: C.brown,
      paddingBottom: 5 * s,
      marginBottom: 7 * s,
    },
    headerLeft: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: 6 * s,
    },
    bizLogoWrap: {
      borderRadius: 4,
      overflow: 'hidden',
      borderWidth: 0.5,
      borderColor: C.border,
      marginRight: 6 * s,
      flexShrink: 0,
      backgroundColor: C.surface,
    },
    bizLogoImg: {
      maxHeight: 26 * s,
      maxWidth: 60 * s,
      objectFit: 'contain',
    },
    bizName: {
      fontSize: 12 * s,
      fontWeight: 'bold',
      color: C.maroon,
      flex: 1,
      flexShrink: 1,
    },
    fallbackDate: {
      fontSize: 9 * s,
      fontWeight: 'bold',
      color: C.brown,
    },
    headerRight: {
      alignItems: 'flex-end',
      flexShrink: 0,
      marginLeft: 4 * s,
    },
    bookingId: {
      fontSize: 9 * s,
      fontFamily: 'BookifyMono',
      fontWeight: 'bold',
      color: C.textDark,
    },
    dateTime: {
      fontSize: 8.5 * s,
      fontFamily: 'BookifyMono',
      color: C.brownSecondary,
      marginTop: 1.5,
    },
    addrRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'stretch',
      marginBottom: 7 * s,
    },
    senderBox: {
      width: '48.8%',
      backgroundColor: C.creamLight,
      borderWidth: 0.75,
      borderColor: C.border,
      borderRadius: 4,
      padding: 6.5 * s,
    },
    receiverBox: {
      width: '48.8%',
      backgroundColor: C.surface,
      borderWidth: 1.5,
      borderColor: C.brown,
      borderRadius: 4,
      padding: 6.5 * s,
    },
    secLabelSender: {
      fontSize: 10 * s,
      fontWeight: 'bold',
      color: C.brownSecondary,
      marginBottom: 2 * s,
      textAlign: 'left',
    },
    secLabelReceiver: {
      fontSize: 10 * s,
      fontWeight: 'bold',
      color: C.maroon,
      marginBottom: 2 * s,
      textAlign: 'left',
    },
    senderName: {
      fontSize: 10 * s,
      fontWeight: 'bold',
      color: C.textDark,
      marginBottom: 2 * s,
      textAlign: 'left',
    },
    receiverName: {
      fontSize: 10.5 * s,
      fontWeight: 'bold',
      color: C.textDark,
      marginBottom: 2 * s,
      textAlign: 'left',
    },
    addrText: {
      fontSize: 9 * s,
      color: C.textDark,
      lineHeight: 1.35,
      marginBottom: 2 * s,
      textAlign: 'justify',
    },
    cityStateText: {
      fontSize: 9 * s,
      fontWeight: 'bold',
      color: C.textDark,
      lineHeight: 1.3,
      marginBottom: 2 * s,
      textAlign: 'left',
    },
    senderPin: {
      fontSize: 11 * s,
      fontFamily: 'BookifyMono',
      fontWeight: 'bold',
      color: C.textDark,
      marginBottom: 1.5 * s,
      textAlign: 'left',
    },
    receiverPin: {
      fontSize: 12 * s,
      fontFamily: 'BookifyMono',
      fontWeight: 'bold',
      color: C.maroon,
      marginTop: 1.5 * s,
      marginBottom: 2 * s,
      textAlign: 'left',
    },
    phoneText: {
      fontSize: 9 * s,
      fontFamily: 'BookifyMono',
      fontWeight: 'bold',
      color: C.textDark,
      textAlign: 'left',
    },
    subNote: {
      fontSize: 9 * s,
      color: C.brownSecondary,
      marginTop: 2 * s,
      lineHeight: 1.25,
      textAlign: 'left',
    },
    customGroup: {
      marginTop: 3 * s,
    },
    specsSection: {
      borderTopWidth: 0.75,
      borderTopColor: C.border,
      paddingTop: 5.5 * s,
    },
    specsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    specItem: {
      width: '50%',
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingRight: 5 * s,
      marginBottom: 2.5 * s,
    },
    specLabel: {
      fontSize: 9 * s,
      color: C.brownSecondary,
    },
    specValue: {
      fontSize: 9 * s,
      fontWeight: 'bold',
      color: C.textDark,
    },
    contentsRow: {
      marginTop: 2 * s,
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    handlingRow: {
      marginTop: 4 * s,
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    handlingText: {
      fontSize: 9 * s,
      fontWeight: 'bold',
      color: C.maroon,
      marginRight: 8 * s,
    },
    footer: {
      marginTop: 6 * s,
      flexDirection: 'column',
      alignItems: 'flex-end',
    },
    bookifyLogo: {
      height: 13 * s,
      maxWidth: 56 * s,
      objectFit: 'contain',
    },
    footerBrandText: {
      fontSize: 8 * s,
      fontWeight: 'bold',
      color: C.brown,
      marginTop: 1.5 * s,
      textAlign: 'right',
    },
  });

  const senderTitle = `${slip.pickupAddress.contactPerson}${slip.customerCustomId ? ` (${slip.customerCustomId})` : ''}`;
  const senderAddr = [
    slip.pickupAddress.addressLine1,
    slip.pickupAddress.addressLine2,
    slip.pickupAddress.landmark,
  ]
    .filter(Boolean)
    .join(', ');
  const receiverAddr = [
    slip.receiverAddress.addressLine1,
    slip.receiverAddress.addressLine2,
    slip.receiverAddress.landmark,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.card} wrap={false}>
      {renderBorder ? (
        renderBorder({ paddingPt: borderThickness })
      ) : (
        <VintageBorderFrame
          thicknessPt={borderThickness}
          widthPt={resolvedWidthPt}
          heightPt={resolvedHeightPt}
        />
      )}

      {/* SECTION A: HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {hasBizLogo ? (
            <View style={styles.bizLogoWrap}>
              <Image src={safeBizLogoSrc} style={styles.bizLogoImg} />
            </View>
          ) : null}
          {hasBizName ? (
            <Text style={[styles.bizName, { fontFamily: pickFont(bizName) }]}>{bizName}</Text>
          ) : !hasBizLogo ? (
            <Text style={[styles.fallbackDate, { fontFamily: 'BookifySans' }]}>
              {[day, date].filter(Boolean).join('  ')}
            </Text>
          ) : null}
        </View>

        <View style={styles.headerRight}>
          <Text style={styles.bookingId}>{slip.bookingId}</Text>
          {dateTime ? <Text style={styles.dateTime}>{dateTime}</Text> : null}
          {!dateTime && time ? <Text style={styles.dateTime}>{time}</Text> : null}
        </View>
      </View>

      {/* SECTION B: 2-COLUMN HORIZONTAL ADDRESSES (Sender Left | Receiver Right) */}
      <View style={styles.addrRow}>
        {/* Sender (Left) */}
        <View style={styles.senderBox}>
          <Text style={[styles.secLabelSender, { fontFamily: pickFont(isHi ? 'प्रेषक' : 'From') }]}>
            {isHi ? 'प्रेषक (From)' : 'From (Sender)'}
          </Text>
          <Text style={[styles.senderName, { fontFamily: pickFont(senderTitle) }]}>
            {senderTitle}
          </Text>
          <Text style={[styles.addrText, { fontFamily: pickFont(senderAddr) }]}>{senderAddr}</Text>
          <Text style={[styles.cityStateText, { fontFamily: pickFont(`${slip.pickupAddress.city} ${slip.pickupAddress.state}`) }]}>
            {slip.pickupAddress.city}, {slip.pickupAddress.state}
          </Text>
          <Text style={styles.senderPin}>PIN: {slip.pickupAddress.pincode}</Text>
          <Text style={styles.phoneText}>
            Ph: {slip.pickupAddress.mobile}
            {isDisplayableValue(slip.pickupAddress.alternateMobile) ? ` / ${slip.pickupAddress.alternateMobile}` : ''}
          </Text>
          {sec1Fields.length > 0 ? (
            <View style={styles.customGroup}>
              {sec1Fields.map((cf, idx) => (
                <Text key={idx} style={[styles.subNote, { fontFamily: pickFont(`${cf.label} ${cf.value}`) }]}>
                  {cf.label}: <Text style={{ fontWeight: 'bold', color: C.textDark }}>{formatDisplayValue(cf.value)}</Text>
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        {/* Receiver (Right, Higher Priority) */}
        <View style={styles.receiverBox}>
          <Text style={[styles.secLabelReceiver, { fontFamily: pickFont(isHi ? 'प्राप्तकर्ता' : 'To') }]}>
            {isHi ? 'प्राप्तकर्ता (To)' : 'To (Recipient)'}
          </Text>
          <Text style={[styles.receiverName, { fontFamily: pickFont(slip.receiverAddress.contactPerson) }]}>
            {slip.receiverAddress.contactPerson}
          </Text>
          <Text style={[styles.addrText, { fontFamily: pickFont(receiverAddr) }]}>{receiverAddr}</Text>
          <Text style={[styles.cityStateText, { fontFamily: pickFont(`${slip.receiverAddress.city} ${slip.receiverAddress.state}`) }]}>
            {slip.receiverAddress.city}, {slip.receiverAddress.state}
          </Text>
          <Text style={styles.receiverPin}>PIN: {slip.receiverAddress.pincode}</Text>
          <Text style={styles.phoneText}>
            Ph: {slip.receiverAddress.mobile}
            {isDisplayableValue(slip.receiverAddress.alternateMobile) ? ` / ${slip.receiverAddress.alternateMobile}` : ''}
          </Text>
          {isDisplayableValue(slip.receiverAddress.preferredTimeSlot) ? (
            <Text style={[styles.subNote, { fontFamily: pickFont(slip.receiverAddress.preferredTimeSlot!) }]}>
              {slip.receiverAddress.preferredTimeSlot}
            </Text>
          ) : null}
          {sec2Fields.length > 0 ? (
            <View style={styles.customGroup}>
              {sec2Fields.map((cf, idx) => (
                <Text key={idx} style={[styles.subNote, { fontFamily: pickFont(`${cf.label} ${cf.value}`) }]}>
                  {cf.label}: <Text style={{ fontWeight: 'bold', color: C.textDark }}>{formatDisplayValue(cf.value)}</Text>
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {/* SECTION C: DIRECT TYPOGRAPHY SHIPMENT DETAILS (No Individual Boxes) */}
      <View style={styles.specsSection}>
        <View style={styles.specsGrid}>
          {specRows.map((row, idx) => {
            const valFont = pickFont(row.value, 'BookifyMono');
            return (
              <View key={idx} style={styles.specItem}>
                <Text style={[styles.specLabel, { fontFamily: pickFont(row.label) }]}>{row.label}: </Text>
                <Text style={[styles.specValue, { fontFamily: valFont }]}>{row.value}</Text>
              </View>
            );
          })}
        </View>

        {isDisplayableValue(slip.parcel.contentsDescription) ? (
          <View style={styles.contentsRow}>
            <Text style={[styles.specLabel, { fontFamily: 'BookifySans' }]}>
              {isHi ? 'विवरण: ' : 'Contents: '}
            </Text>
            <Text style={[styles.specValue, { fontFamily: pickFont(slip.parcel.contentsDescription) }]}>
              {slip.parcel.contentsDescription}
            </Text>
          </View>
        ) : null}
      </View>

      {/* SECTION D: HANDLING INSTRUCTIONS (Only if non-empty) */}
      {slip.handlingInstructions.length > 0 ? (
        <View style={styles.handlingRow}>
          {slip.handlingInstructions.map((inst) => (
            <Text key={inst} style={[styles.handlingText, { fontFamily: 'BookifySans' }]}>
              • {formatSentenceCaseEnum(inst)}
            </Text>
          ))}
        </View>
      ) : null}

      {/* SECTION E: COMPACT FOOTER (Small Official Bookify Logo + Bookify Logistics Udaipur) */}
      <View style={styles.footer}>
        {safeBookifyLogoSrc ? <Image src={safeBookifyLogoSrc} style={styles.bookifyLogo} /> : null}
        <Text style={[styles.footerBrandText, { fontFamily: 'BookifySans' }]}>
          Bookify Logistics Udaipur
        </Text>
      </View>
    </View>
  );
}
