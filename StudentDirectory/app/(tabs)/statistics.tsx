import { useEffect, useMemo, useState } from "react"; //git check 
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import StatBar from "@/components/stat-bar";
import { clearStoredStudents, useStudents } from "@/context/students-context";

const BAR_COLOURS = [
  "#0D9488",
  "#185FA5",
  "#7C3AED",
  "#F59E0B",
  "#EF4444",
  "#059669",
];

export default function Statistics() {
  const { students, dispatch } = useStudents();
  const [lastOpened, setLastOpened] = useState<string | null>(null);

  // Read the saved timestamp when the Statistics screen opens.
  useEffect(() => {
    // Import AsyncStorage here through the package.
    import("@react-native-async-storage/async-storage")
      .then((AsyncStorageModule) =>
        AsyncStorageModule.default.getItem("@last_opened")
      )
      .then(setLastOpened)
      .catch((error) => {
        console.error("Could not read last-opened time:", error);
      });
  }, []);

  const deptStats = useMemo(() => {
    const counts: Record<string, number> = {};

    students.forEach((student) => {
      counts[student.department] =
        (counts[student.department] ?? 0) + 1;
    });

    return Object.entries(counts)
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count);
  }, [students]);

  const topSkills = useMemo(() => {
    const counts: Record<string, number> = {};

    students.forEach((student) => {
      student.skills.forEach((skill) => {
        counts[skill] = (counts[skill] ?? 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [students]);

  const clearStorage = async () => {
    try {
      await clearStoredStudents();
      dispatch({ type: "RESET" });
    } catch (error) {
      console.error("Could not clear student storage:", error);
    }
  };

  const confirmClearStorage = () => {
    const message = "Clear saved students and restore the original list?";

    if (Platform.OS === "web") {
      if (window.confirm(message)) {
        void clearStorage();
      }
      return;
    }

    Alert.alert("Clear Storage", message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => void clearStorage(),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>{students.length}</Text>
          <Text style={styles.summaryLabel}>Total Students</Text>
        </View>

        {lastOpened && (
          <Text style={styles.lastOpened}>
            Last opened: {new Date(lastOpened).toLocaleString()}
          </Text>
        )}

        <Text style={styles.sectionTitle}>By Department</Text>
        <View style={styles.card}>
          {deptStats.map(({ department, count }, index) => (
            <StatBar
              key={department}
              label={department}
              count={count}
              total={students.length}
              colour={BAR_COLOURS[index % BAR_COLOURS.length]}
            />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Top Skills</Text>
        <View style={styles.card}>
          {topSkills.map(({ skill, count }, index) => (
            <View key={skill} style={styles.skillRow}>
              <Text style={styles.rank}>#{index + 1}</Text>
              <Text style={styles.skillName}>{skill}</Text>
              <Text style={styles.skillCount}>
                {count} student{count !== 1 ? "s" : ""}
              </Text>
            </View>
          ))}
        </View>

        <Pressable
          style={styles.clearButton}
          onPress={confirmClearStorage}
        >
          <Text style={styles.clearButtonText}>Clear Storage</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  summaryCard: {
    backgroundColor: "#0D1F4E",
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    marginBottom: 12,
  },
  summaryNumber: {
    fontSize: 48,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  summaryLabel: {
    fontSize: 14,
    color: "#CCFBF1",
    marginTop: 4,
  },
  lastOpened: {
    color: "#64748B",
    fontSize: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  skillRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  rank: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0D9488",
    width: 32,
  },
  skillName: {
    flex: 1,
    fontSize: 14,
    color: "#334155",
  },
  skillCount: {
    fontSize: 12,
    color: "#94A3B8",
  },
  clearButton: {
    backgroundColor: "#EF4444",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20,
  },
  clearButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});