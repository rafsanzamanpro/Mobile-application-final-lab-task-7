import { router } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import StudentItem from "@/components/student-item";
import StudentDetail from "@/components/student-detail";
import SearchBar from "@/components/search-bar";
import { useStudents } from "@/context/students-context";
import { useDebounce } from "@/hooks/use-debounce";
import type { Student } from "@/data/students";

export default function HomeScreen() {
  const [query, setQuery] = useState("");

  const searchRef = useRef<TextInput>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchRef.current?.focus();
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  const debouncedQuery = useDebounce(query, 300);
  const { students, isLoading, dispatch } = useStudents();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const handleSelect = useCallback((student: Student) => {
    setSelectedStudent((previous) =>
      previous?.id === student.id ? null : student
    );
  }, []);

  const selected =
    students.find((student) => student.id === selectedStudent?.id) ?? null;

  const filtered = useMemo(() => {
    const searchText = debouncedQuery.toLowerCase();

    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(searchText) ||
        student.department.toLowerCase().includes(searchText)
    );
  }, [students, debouncedQuery]);

  const resetStudents = () => {
    dispatch({ type: "RESET" });
    setQuery("");
    setSelectedStudent(null);
  };

  const handleReset = () => {
    const message = "Restore the original student list?";

    if (Platform.OS === "web") {
      if (window.confirm(message)) {
        resetStudents();
      }
      return;
    }

    Alert.alert("Reset Directory", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: resetStudents },
    ]);
  };

  // Keep this check after all hooks.
  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#0D9488" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.titleBar}>
        <Text style={styles.title}>Student Directory</Text>

        <View style={styles.headerButtons}>
          <Pressable style={styles.resetButton} onPress={handleReset}>
            <Text style={styles.addButtonText}>Reset</Text>
          </Pressable>

          <Pressable
            style={styles.addButton}
            onPress={() => router.push("/(tabs)/add-student")}
          >
            <Text style={styles.addButtonText}>+ Add</Text>
          </Pressable>
        </View>
      </View>

      <SearchBar
        ref={searchRef}
        value={query}
        onChangeText={setQuery}
      />

      <FlatList
        data={filtered}
        keyExtractor={(student) => student.id}
        renderItem={({ item }) => (
          <StudentItem
            student={item}
            onPress={handleSelect}
            isSelected={selectedStudent?.id === item.id}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              No students match "{query}"
            </Text>
          </View>
        }
      />

      {selected && <StudentDetail student={selected} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },
  titleBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#0D1F4E",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  headerButtons: {
    flexDirection: "row",
    gap: 8,
  },
  addButton: {
    backgroundColor: "#0D9488",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  resetButton: {
    backgroundColor: "#64748B",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  empty: {
    padding: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#94A3B8",
  },
});