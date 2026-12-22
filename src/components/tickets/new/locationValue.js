// שדות המיקום של קריאה. כל בחירה מאפסת את הפירוט של הבחירה הקודמת.
export const roomLocation = (room) => ({
  room_number: room.room_number, room_label: room.room_label, room_area: room.room_area,
  public_area_key: null, public_area_label: null, public_area_near_room: "", public_area_location: "", location_type: "room",
});
export const areaLocation = (area, location = "") => ({
  room_number: null, room_label: null, room_area: area.room_area,
  public_area_key: area.area_key, public_area_label: area.area_label,
  public_area_near_room: "", public_area_location: location, location_type: "public_area",
});
