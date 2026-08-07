import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator, Image } from "react-native";
import { showAlert } from "@/lib/alert";
import { useRouter } from "expo-router";
import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useVerificationRequests } from "@/hooks/queries/use-verification";
import * as verification from "@/lib/api/services/verification.service";
import type { DocumentType, VerificationRequestType } from "@/lib/api/types";

const OPTIONS: {
  key: VerificationRequestType;
  label: string;
  doc: DocumentType;
  hint: string;
}[] = [
  { key: "STUDENT_DISCOUNT", label: "Student discount", doc: "STUDENT_ID", hint: "Upload your student ID card" },
  { key: "SENIOR_DISCOUNT", label: "Senior citizen discount", doc: "SENIOR_CITIZEN_ID", hint: "Upload your senior citizen ID" },
  { key: "DISABILITY_DISCOUNT", label: "Disability discount", doc: "DISABILITY_CERTIFICATE", hint: "Upload your disability certificate" },
  { key: "IDENTITY_VERIFICATION", label: "Verify my identity", doc: "CITIZENSHIP", hint: "Upload your citizenship" },
];

function statusColor(status: string | undefined, colors: ReturnType<typeof useColors>) {
  switch ((status ?? "").toUpperCase()) {
    case "APPROVED": return colors.success;
    case "REJECTED": return colors.error;
    case "PENDING": return colors.warning;
    default: return colors.muted;
  }
}

function formatLabel(value: string): string {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function KycScreen() {
  const colors = useColors();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [selected, setSelected] = useState<VerificationRequestType>("STUDENT_DISCOUNT");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState<Set<string>>(new Set());

  const requests = useVerificationRequests(user?.id);

  const option = OPTIONS.find((o) => o.key === selected)!;
  // Only one verification can be in flight at a time — once any request is
  // active, there's nothing to pick: just show where it stands.
  const activeRequest = requests.data?.find((r) => r.status?.toUpperCase() !== "REJECTED");

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert("Permission needed", "Allow photo access to attach a document.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
  };

  const submit = async () => {
    if (!user) return;
    if (!imageUri) {
      showAlert("Attach a document", option.hint);
      return;
    }
    setSubmitting(true);
    try {
      const doc = await verification.uploadDocument(option.doc, imageUri, selected);
      await verification.submitVerification({
        userId: user.id,
        fullName: user.fullName,
        phone: user.phone,
        requestType: selected,
        documentIds: [doc.documentId],
      });
      setImageUri(null);
      await requests.refetch();
      showAlert("Submitted", "Your document is under review. You'll be notified once approved.");
    } catch (e) {
      showAlert("Upload failed", e instanceof Error ? e.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    section: { marginBottom: 16, padding: 16 },
    sectionTitle: { fontSize: 12, fontWeight: "700", color: colors.muted, marginBottom: 12, textTransform: "uppercase" },
    option: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
    optionLabel: { fontSize: 15, color: colors.foreground },
    hint: { fontSize: 12, color: colors.muted, marginBottom: 12 },
    picker: { borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, borderRadius: 12, padding: 20, alignItems: "center", gap: 8 },
    preview: { width: "100%", height: 180, borderRadius: 12, marginBottom: 12 },
    reqRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 },
    thumbRow: { flexDirection: "row", gap: 8, paddingBottom: 8 },
    thumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: colors.surface },
    thumbFallback: { alignItems: "center", justifyContent: "center" },
    reqType: { fontSize: 14, color: colors.foreground },
    reqStatus: { fontSize: 12, fontWeight: "700" },
    muted: { color: colors.muted, fontSize: 13 },
    statusBanner: { flexDirection: "row", alignItems: "center", gap: 10 },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 16 }}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={styles.title}>Verify your account</Text>
        </View>

        {requests.isLoading ? (
          <Card style={styles.section}>
            <ActivityIndicator color={colors.primary} />
          </Card>
        ) : activeRequest ? (
          <Card style={styles.section}>
            <View style={styles.statusBanner}>
              <MaterialIcons
                name={activeRequest.status?.toUpperCase() === "APPROVED" ? "check-circle" : "hourglass-top"}
                size={22}
                color={statusColor(activeRequest.kycStatus ?? activeRequest.status, colors)}
              />
              <Text style={styles.muted}>
                Your {formatLabel(activeRequest.requestType ?? "verification").toLowerCase()} request is{" "}
                {formatLabel(activeRequest.kycStatus ?? activeRequest.status ?? "pending").toLowerCase()}.
              </Text>
            </View>
          </Card>
        ) : (
          <>
            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>What are you verifying?</Text>
              {OPTIONS.map((o) => (
                <Pressable key={o.key} style={styles.option} onPress={() => setSelected(o.key)}>
                  <View style={styles.radio}>{selected === o.key && <View style={styles.radioDot} />}</View>
                  <Text style={styles.optionLabel}>{o.label}</Text>
                </Pressable>
              ))}
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Document</Text>
              <Text style={styles.hint}>{option.hint}</Text>
              {imageUri && <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />}
              <Pressable style={styles.picker} onPress={pickImage}>
                <MaterialIcons name={imageUri ? "check-circle" : "add-a-photo"} size={28} color={colors.primary} />
                <Text style={styles.muted}>{imageUri ? "Change photo" : "Attach a photo"}</Text>
              </Pressable>
            </Card>

            <Button onPress={submit} fullWidth disabled={submitting || !imageUri}>
              {submitting ? "Submitting…" : "Submit for review"}
            </Button>
          </>
        )}

        <Card style={[styles.section, { marginTop: 16 }]}>
          <Text style={styles.sectionTitle}>Your requests</Text>
          {requests.isLoading && <ActivityIndicator color={colors.primary} />}
          {!requests.isLoading && (requests.data?.length ?? 0) === 0 && (
            <Text style={styles.muted}>No verification requests yet.</Text>
          )}
          {requests.data?.map((r, i) => (
            <View key={r.requestId ?? r.id ?? i}>
              <View style={styles.reqRow}>
                <Text style={styles.reqType}>{formatLabel(r.requestType ?? "Request")}</Text>
                <Text style={[styles.reqStatus, { color: statusColor(r.kycStatus ?? r.status, colors) }]}>
                  {formatLabel(r.kycStatus ?? r.status ?? "Pending")}
                </Text>
              </View>
              {(r.documents?.length ?? 0) > 0 && (
                <View style={styles.thumbRow}>
                  {r.documents!.map((d) =>
                    brokenThumbs.has(d.docId) ? (
                      <View key={d.docId} style={[styles.thumb, styles.thumbFallback]}>
                        <MaterialIcons name="image" size={22} color={colors.muted} />
                      </View>
                    ) : (
                      <Image
                        key={d.docId}
                        source={{ uri: d.s3Path }}
                        style={styles.thumb}
                        resizeMode="cover"
                        onError={() => setBrokenThumbs((prev) => new Set(prev).add(d.docId))}
                      />
                    ),
                  )}
                </View>
              )}
            </View>
          ))}
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
