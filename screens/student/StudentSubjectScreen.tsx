import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import {
  ClassworkRow,
  InitialsAvatar,
  SectionLabel,
} from "@/components/student/ClassroomParts";
import { AverageBadge, GradedList } from "@/components/student/GradesParts";
import { QueryState, ScreenTemplate, SegmentedTabs, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing, Type } from "@/constants/tokens";
import { useStudentSubject, useStudentSubjectPeople } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import type { ClassworkItemDto, PersonDto } from "@/types/api";
import { classworkRoute } from "@/utils/studentRoutes";

type Props = NativeStackScreenProps<StudentStackParamList, "StudentSubject">;

type Tab = "classwork" | "people" | "grades";

const TABS: { value: Tab; label: string }[] = [
  { value: "classwork", label: "Classwork" },
  { value: "people", label: "People" },
  { value: "grades", label: "Grades" },
];

/** One subject of the student's class, like the web Subject page. */
export default function StudentSubjectScreen({ navigation, route }: Props) {
  const { subjectId, name, colorHex } = route.params;
  const [tab, setTab] = useState<Tab>("classwork");
  const page = useStudentSubject(subjectId);
  const people = useStudentSubjectPeople(subjectId, tab === "people");

  const color = page.data?.subject.colorHex ?? colorHex;
  const teacher = page.data?.subject.teacherName;

  const openItem = (item: ClassworkItemDto) => {
    const route = classworkRoute(item.kind, item.id, item.title);
    return route ? () => navigation.navigate(route.screen, route.params) : undefined;
  };

  return (
    <ScreenTemplate
      title={page.data?.subject.name ?? name}
      onBack={() => navigation.goBack()}
      headerStyle={{ backgroundColor: color }}
    >
      <View style={styles.content}>
        {teacher ? (
          <Text style={Type.meta} color={Palette.text.secondary}>
            {teacher}
          </Text>
        ) : null}

        <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />

        {tab === "people" ? (
          <QueryState isLoading={people.isLoading} error={people.error} onRetry={people.refetch}>
            {people.data ? (
              <>
                <PeopleList
                  title="Teachers"
                  people={people.data.teachers}
                  color={color}
                  empty="No teacher in the timetable yet."
                />
                <PeopleList
                  title={`Classmates (${people.data.students.length})`}
                  people={people.data.students}
                  color={Palette.text.tertiary}
                  empty="No classmates listed."
                />
              </>
            ) : null}
          </QueryState>
        ) : (
          <QueryState isLoading={page.isLoading} error={page.error} onRetry={page.refetch}>
            {page.data ? (
              tab === "classwork" ? (
                <>
                  {page.data.upcoming.length ? (
                    <View style={[styles.box, Shadow.card]}>
                      <Text style={Type.cardHeading} color={Palette.text.primary}>
                        Upcoming
                      </Text>
                      {page.data.upcoming.map((item) => (
                        <ClassworkRow
                          key={`u-${item.kind}-${item.id}`}
                          item={item}
                          colorHex={color}
                          onPress={openItem(item)}
                        />
                      ))}
                    </View>
                  ) : null}

                  <SectionLabel>All classwork</SectionLabel>
                  {page.data.items.length ? (
                    page.data.items.map((item) => (
                      <ClassworkRow
                        key={`${item.kind}-${item.id}`}
                        item={item}
                        colorHex={color}
                        onPress={openItem(item)}
                      />
                    ))
                  ) : (
                    <Text style={styles.empty} color={Palette.text.secondary}>
                      Your teacher hasn&apos;t posted anything yet.
                    </Text>
                  )}
                </>
              ) : (
                <View style={[styles.box, Shadow.card]}>
                  <View style={styles.avgRow}>
                    <Text style={[Type.cardHeading, styles.flex]} color={Palette.text.primary}>
                      Average
                    </Text>
                    <AverageBadge value={page.data.averagePercent} color={color} />
                  </View>
                  <GradedList items={page.data.items} />
                </View>
              )
            ) : null}
          </QueryState>
        )}
      </View>
    </ScreenTemplate>
  );
}

function PeopleList({
  title,
  people,
  color,
  empty,
}: {
  title: string;
  people: PersonDto[];
  color: string;
  empty: string;
}) {
  return (
    <View style={[styles.box, Shadow.card]}>
      <Text style={Type.cardHeading} color={Palette.text.primary}>
        {title}
      </Text>
      {people.length ? (
        people.map((person, index) => (
          <View key={`${person.name}-${index}`} style={styles.person}>
            <InitialsAvatar initials={person.initials} color={color} size={32} />
            <Text style={Type.meta} color={Palette.text.primary}>
              {person.name}
            </Text>
          </View>
        ))
      ) : (
        <Text style={Type.caption} color={Palette.text.tertiary}>
          {empty}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  box: {
    padding: 14,
    gap: 10,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  avgRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  flex: { flex: 1 },
  person: { flexDirection: "row", alignItems: "center", gap: 10 },
  empty: { textAlign: "center", fontSize: 14, marginTop: 8 },
});
