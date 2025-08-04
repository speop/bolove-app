import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import {Button, Layout, Text, useTheme} from '@ui-kitten/components';
import Markdown from 'react-native-markdown-display';
import {useRouter} from "expo-router";
import {HeaderBar} from "@/components/headerBars";

const eulaText = `
**1. Účel Aplikace**: Aplikace **UNILOVE** slouží k seznamování, hodnocení a párování uživatelů. Funkce vyhledávání a párování budou dostupné pouze v období od 21. srpna 2025 do 24. srpna 2025.

**2. Zákaz zasílání citlivých a nevhodných dat**: Aplikace **UNILOVE** výslovně zakazuje zasílání citlivých, osobních nebo jiných nevhodných údajů prostřednictvím chatu nebo jiných funkcí aplikace. Jakékoliv porušení tohoto pravidla je na zodpovědnosti uživatele. BoApps nenese žádnou odpovědnost za únik nebo zneužití citlivých dat, která uživatelé mohou omylem nebo záměrně zaslat přes aplikaci.

**3. Omezené období fungování**: Funkce vyhledávání a párování budou k dispozici pouze od 21. srpna 2025 do 24. srpna 2025. Všechna data spojená s aplikací, včetně informací o uživatelských účtech, budou automaticky smazána k 31. srpnu 2025, kdy dojde k vypnutí serverů.

**4. Věk uživatelů**: Aplikace **UNILOVE** je určena výhradně pro osoby starší 18 let. Používáním aplikace potvrzujete, že jste starší 18 let.

**5. Oprávnění a licencování**: Tato EULA uděluje uživateli omezenou, nevýhradní, nepřenosnou licenci na používání Aplikace na zařízení, na kterém je nainstalována. Tato licence je platná pouze pro osobní, nekomerční použití.

**6. Změny a ukončení**: BoApps si vyhrazuje právo kdykoli změnit podmínky této EULA. Uživatelé budou informováni o jakýchkoliv změnách. V případě porušení podmínek této EULA může být uživatelský účet okamžitě zablokován bez náhrady.

**7. Ochrana osobních údajů**: BoApps respektuje ochranu osobních údajů, ale nenese žádnou odpovědnost za zneužití osobních dat, které uživatelé mohou sdílet prostřednictvím aplikace. Používání aplikace je na vlastní riziko uživatele.

**8. Závěrečná ustanovení**: Tato EULA se řídí právními předpisy platnými v zemi, kde byla aplikace stažena, a jakékoli spory budou řešeny příslušnými soudy v této jurisdikci.
`

export type EulaProps = {
    embedded?: boolean;
};

const Eula = (props: EulaProps) => {
    const router = useRouter();
    const theme = useTheme();

    const handleClose = () => {
       router.back();
    };

    return (
        <Layout style={styles.container}>
            {!props.embedded && <HeaderBar />}
            <ScrollView style={styles.scrollView}>
                <Text category="h6">End User License Agreement (EULA)</Text>
                <Markdown style={{...markdownStyles,
                    body: { color: theme['text-basic-color'] },
                    heading1: { color: theme['text-basic-color'] },
                    heading2: { color: theme['text-basic-color'] }}}>{eulaText}</Markdown>
            </ScrollView>
        </Layout>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: "transparent",
        flex: 1,
        padding: 20,
    },
    scrollView: {
        flexGrow: 1, // Ensure ScrollView takes up full height and can scroll
        paddingBottom: 20, // To add padding at the bottom of the ScrollView
    },
    paragraph: {
        marginVertical: 8,
        fontSize: 16,
    },
    button: {
        marginTop: 20,
    },
});

const markdownStyles = {
    paragraph: {
        marginBottom: 12,
    },
};

export default Eula;
