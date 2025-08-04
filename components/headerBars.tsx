import React, { useState } from 'react';
import { Layout, Button } from '@ui-kitten/components';
import {Feather, FontAwesome5} from '@expo/vector-icons';
import {DrawerMenu} from "@/components/menu";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useRouter} from "expo-router";

export const HeaderBar = () => {
    const [drawerVisible, setDrawerVisible] = useState(false);
    const router = useRouter();

    return (
        <>
            <Layout style={{ flexDirection: 'row', justifyContent: 'space-between', height: 50, backgroundColor: "transparent" }}>
                <Button
                    appearance="ghost"
                    accessoryLeft={(props) => <Feather name="menu" size={24} color={(props?.style as any)?.color ?? '#fff'} />}
                    onPress={() => setDrawerVisible(true)}
                />
                <Button
                    size="small"
                    status="danger"
                    appearance="outline"
                    onPress={async () => {
                        await AsyncStorage.clear();
                        router.replace('/');
                    }}
                    style={{ alignSelf: 'flex-start', marginTop: 10 }}
                >
                    Vymazat AsyncStorage
                </Button>
                <Button
                    appearance="ghost"
                    accessoryRight={(props) => <FontAwesome5 name="user-edit" size={20} color={(props?.style as any)?.color ?? '#fff'}/>}
                    onPress={() =>   router.replace('/background/editProfileScreen')}
                />

            </Layout>

            <DrawerMenu visible={drawerVisible} onClose={() => setDrawerVisible(false)} />
        </>
    );
};
