import {Button} from "@ui-kitten/components";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useRouter} from "expo-router";

export const DevAsyncStorageClearButton = ()=> {
    const router = useRouter();

    return (
        <>
            {process.env.APP_ENV === 'dev'  && (
                <Button
                    size="small"
                    status="danger"
                    appearance="outline"
                    onPress={async () => {
                        await AsyncStorage.clear();
                        router.replace('/');
                    }}
                    style={{ marginTop: 20 }}>
                    Vymazat AsyncStorage
                </Button>
            )}
        </>
    )
}