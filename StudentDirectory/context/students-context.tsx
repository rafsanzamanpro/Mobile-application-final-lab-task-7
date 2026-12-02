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

import { STUDENTS } from "../data/students";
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

const STORAGE_KEY = "@student_directory";

export function StudentsProvider({ children }: { children: ReactNode }) {
  const [students, dispatch] = useReducer(studentsReducer, STUDENTS);
  const [isLoading, setIsLoading] = useState(true);

  // Load the saved student list once when the app starts.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const savedStudents = JSON.parse(raw) as StudentsState;
          dispatch({ type: "LOAD", payload: savedStudents });
        }
      })
      .catch((error) => {
        console.error("AsyncStorage load error:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Save the list whenever it changes, after the initial load finishes.
  useEffect(() => {
    if (isLoading) return;

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(students)).catch(
      (error) => {
        console.error("AsyncStorage save error:", error);
      }
    );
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