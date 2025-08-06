import React, { useEffect, useState } from 'react';
import {ScrollView, Button,} from 'react-native';
import {Layout, Text} from '@ui-kitten/components';
import { getLogs, clearLogs } from '@/lib/logger';
import BackButton from "@/components/backButton";
import {useRouter} from "expo-router";

export default function LoggerScreen() {
  const [logs, setLogs] = useState<string[]>([]);

  const loadLogs = async () => {
    const storedLogs = await getLogs();
    setLogs(storedLogs);
  };

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 1000); // Auto-refresh
    return () => clearInterval(interval);
  }, []);

  const handleClear = async () => {
    await clearLogs();
    setLogs([]);
  };


  const router = useRouter();

  return (
    <Layout style={{ padding: 16, flex: 1, display: "flex", flexDirection: "column" }}>
      <BackButton onPress={() => router.replace("/background")} />
      <ScrollView style={{ marginBottom: 16 }}>
        {logs.map((line, index) => (
          <Text key={index} style={{ fontSize: 12, marginBottom: 4 }}>{line}</Text>
        ))}
      </ScrollView>
      <Button title="Vymazat logy" onPress={handleClear} />
    </Layout>
  );
}
