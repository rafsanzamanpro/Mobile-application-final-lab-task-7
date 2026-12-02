import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";

import { STUDENTS, type Student } from "../data/students";
import {
  studentsReducer,
  type StudentsAction,
  type StudentsState,
} from "./students-reducer";

interface StudentsContextValue {
  students: StudentsState;
  dispatch: Dispatch<StudentsAction>;
  isLoading: boolean;
}

const StudentsContext = createContext<StudentsContextValue | null>(null);

const STUDENT_KEY_PREFIX = "@student_record_";
const STUDENT_IDS_KEY = "@student_ids";
const OLD_STORAGE_KEY = "@student_directory";
const LAST_OPENED_KEY = "@last_opened";

function getStudentKey(id: string): string {
  return `${STUDENT_KEY_PREFIX}${id}`;
}

async function saveStudentsSeparately(students: Student[]): Promise<void> {
  const allKeys = await AsyncStorage.getAllKeys();

  const existingStudentKeys = allKeys.filter((key) =>
    key.startsWith(STUDENT_KEY_PREFIX)
  );

  const newStudentKeys = students.map((student) =>
    getStudentKey(student.id)
  );

  const keysToRemove = existingStudentKeys.filter(
    (key) => !newStudentKeys.includes(key)
  );

  if (keysToRemove.length > 0) {
    await AsyncStorage.multiRemove(keysToRemove);
  }

  const entries: [string, string][] = students.map((student) => [
    getStudentKey(student.id),
    JSON.stringify(student),
  ]);

  if (entries.length > 0) {
    await AsyncStorage.multiSet(entries);
  }

  // Save the IDs in list order so the displayed order is preserved.
  await AsyncStorage.setItem(
    STUDENT_IDS_KEY,
    JSON.stringify(students.map((student) => student.id))
  );
}

async function loadStudentsSeparately(): Promise<Student[] | null> {
  const storedIds = await AsyncStorage.getItem(STUDENT_IDS_KEY);

  if (storedIds !== null) {
    const ids = JSON.parse(storedIds) as string[];

    if (ids.length === 0) {
      return [];
    }

    const keys = ids.map(getStudentKey);
    const pairs = await AsyncStorage.multiGet(keys);

    const studentsByKey = new Map<string, Student>();

    for (const [key, value] of pairs) {
      if (value !== null) {
        studentsByKey.set(key, JSON.parse(value) as Student);
      }
    }

    // Follow the saved ID order and skip any missing records.
    return ids.flatMap((id) => {
      const student = studentsByKey.get(getStudentKey(id));
      return student ? [student] : [];
    });
  }

  // Migrate data from the earlier single-key Week 7 version, if present.
  const oldSavedList = await AsyncStorage.getItem(OLD_STORAGE_KEY);

  if (oldSavedList !== null) {
    const students = JSON.parse(oldSavedList) as Student[];

    await saveStudentsSeparately(students);
    await AsyncStorage.removeItem(OLD_STORAGE_KEY);

    return students;
  }

  return null;
}

export async function clearStoredStudents(): Promise<void> {
  const allKeys = await AsyncStorage.getAllKeys();

  const studentKeys = allKeys.filter(
    (key) =>
      key.startsWith(STUDENT_KEY_PREFIX) ||
      key === STUDENT_IDS_KEY ||
      key === OLD_STORAGE_KEY
  );

  if (studentKeys.length > 0) {
    await AsyncStorage.multiRemove(studentKeys);
  }
}

export function StudentsProvider({ children }: { children: ReactNode }) {
  const [students, dispatch] = useReducer(studentsReducer, STUDENTS);
  const [isLoading, setIsLoading] = useState(true);

  // Load the student list and record the app's opening time.
  useEffect(() => {
    async function loadData() {
      try {
        const savedStudents = await loadStudentsSeparately();

        if (savedStudents !== null) {
          dispatch({ type: "LOAD", payload: savedStudents });
        }

        await AsyncStorage.setItem(
          LAST_OPENED_KEY,
          new Date().toISOString()
        );
      } catch (error) {
        console.error("AsyncStorage load error:", error);
      } finally {
        setIsLoading(false);
      }
    }

    void loadData();
  }, []);

  // Save the current list after loading, and whenever it changes.
  useEffect(() => {
    if (isLoading) return;

    saveStudentsSeparately(students).catch((error) => {
      console.error("AsyncStorage save error:", error);
    });
  }, [students, isLoading]);

  return (
    <StudentsContext.Provider value={{ students, dispatch, isLoading }}>
      {children}
    </StudentsContext.Provider>
  );
}

export function useStudents(): StudentsContextValue {
  const context = useContext(StudentsContext);

  if (!context) {
    throw new Error("useStudents must be used inside a StudentsProvider");
  }

  return context;
}