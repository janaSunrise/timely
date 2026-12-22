import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listPlaces, type Place } from "@/lib/places";
import type { Person, PersonDetails } from "@/lib/plan";
import { formatOffset } from "@/lib/time";

const MAX_RESULTS = 50;

type PersonDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The person being edited, or null to add someone new. */
  person: Person | null;
  now: number;
  onSave: (details: PersonDetails) => void;
};

export function PersonDialog({
  open,
  onOpenChange,
  person,
  now,
  onSave,
}: PersonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            {person ? `Edit ${person.name}` : "Add a person"}
          </DialogTitle>
          <DialogDescription>
            Their hours follow the clock in their city.
          </DialogDescription>
        </DialogHeader>
        <PersonForm person={person} now={now} onSave={onSave} />
      </DialogContent>
    </Dialog>
  );
}

type PersonFormProps = Pick<PersonDialogProps, "person" | "now" | "onSave">;

function PersonForm({ person, now, onSave }: PersonFormProps) {
  const [places] = useState(listPlaces);
  const [name, setName] = useState(person?.name ?? "");
  const [place, setPlace] = useState<Place | null>(
    person && { city: person.city, zone: person.zone },
  );

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (place && name.trim()) onSave({ ...place, name: name.trim() });
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="person-name">Name</Label>
        <Input
          id="person-name"
          className="h-10"
          autoComplete="off"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="person-city">City</Label>
        <Combobox
          items={places}
          value={place}
          onValueChange={setPlace}
          itemToStringLabel={({ city }: Place) => city}
          isItemEqualToValue={isSamePlace}
          limit={MAX_RESULTS}
          autoHighlight
        >
          <ComboboxInput
            id="person-city"
            className="h-10"
            placeholder="Search for a city"
            required
          />
          <ComboboxContent>
            <ComboboxEmpty>
              No match. Try the nearest big city in the same time zone.
            </ComboboxEmpty>
            <ComboboxList>
              {(item: Place) => (
                <ComboboxItem key={`${item.city} ${item.zone}`} value={item}>
                  <span>{item.city}</span>
                  <span className="ml-auto text-muted-foreground">
                    {formatOffset(now, item.zone)}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      <Button type="submit" size="lg" className="h-11" disabled={!place || !name.trim()}>
        {person ? "Save changes" : "Add person"}
      </Button>
    </form>
  );
}

function isSamePlace(a: Place, b: Place) {
  return a.city === b.city && a.zone === b.zone;
}
