import React, { useState } from 'react';
import { Layout, Button } from '@ui-kitten/components';
import { Feather } from '@expo/vector-icons';
import { View, Text } from 'react-native';

export const HeaderBar = () => {
    const [menuVisible, setMenuVisible] = useState(false);

    return (
        <>
            <Layout
                style={{
                    flexDirection: 'row',
                    height: 50,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                }}
            >
                {/* Menu Button */}
                <Button
                    appearance="ghost"
                    accessoryLeft={() => (
                        <Feather name="menu" size={24} color="#222" />
                    )}
                    onPress={() => setMenuVisible(true)}
                    style={{ padding: 0 }}
                />

                {/* Edit Button */}
                <Button
                    appearance="ghost"
                    accessoryRight={() => (
                        <Feather name="edit" size={20} color="#222" />
                    )}
                    onPress={() => {
                        // logika pro editaci
                    }}
                    style={{ padding: 0 }}
                />
            </Layout>

            {/* Zobrazit menu */}
            {menuVisible && (
                <Layout
                    style={{
                        position: 'absolute',
                        top: 50,
                        left: 0,
                        right: 0,
                        backgroundColor: '#f9f9f9',
                        borderTopWidth: 1,
                        borderColor: '#ddd',
                        padding: 16,
                        zIndex: 10,
                    }}
                >
                    <Text style={{ marginBottom: 12 }}>📋 Menu</Text>

                    <Button style={{ marginBottom: 8 }} onPress={() => console.log('Profil')}>Profil</Button>
                    <Button style={{ marginBottom: 8 }} onPress={() => console.log('Zprávy')}>Zprávy</Button>
                    <Button style={{ marginBottom: 8 }} onPress={() => console.log('Nastavení')}>Nastavení</Button>
                    <Button style={{ marginBottom: 8 }} onPress={() => console.log('Odhlásit se')}>Odhlásit se</Button>

                    <Button
                        status="basic"
                        appearance="ghost"
                        onPress={() => setMenuVisible(false)}
                        style={{ marginTop: 16 }}
                    >
                        Zavřít menu
                    </Button>
                </Layout>
            )}
        </>
    );
};
