import { ReactNode } from "react";

export interface Section {
  floor_name: ReactNode;
  block_name: ReactNode;
  id: string;
  name: string;
  floor_id: string;
  description: string;
  display_order: number;
}


export interface Branch {
  id: string;
  name: string;
  code: string;
  display_order: number;
}

export interface Block {
  id: string;
  branch_id: string;
  name: string;
  description: string;
  display_order: number;
}

export interface Floor {
  id: string;
  block_id: string;
  name: string;
  description: string;
  display_order: number;
}

export interface Location {
  id: string;
  floor_id: string;
  name: string;
  description: string;
  display_order: number;
}

export interface Manufacturer {
  id: string;
  name: string;
  mainstream_url: string;
  substream_url: string;
  mobile_url: string;
  display_order: number;
}

export interface NVR {
  id: string;
  asset_number: string;
  serial_number: string;
  model_name: string;
  manufacturer_id: string;
  ip_address: string;
  username: string;
  password: string;
  location_id: string;
  installed_date: string;
  display_order: number;
  status: boolean;
}


export interface Nvr {
  floor_name: ReactNode;
  location_name: ReactNode;
  block_name: ReactNode;
  id: string;
  section_id: string;
  asset_no: string;
  serial_number: string;
  model_name: string;
  ip_address: string;
  manufacturer: string;
  vendor: string;
  install_date: string;
  last_working_on?: string;
  is_working?: any;
  status?: number;
}

export interface Camera {
  location_name: ReactNode;
  floor_name: ReactNode;
  block_name: ReactNode;
  id: string;
  section_id: string;
  latitude: string;
  longitude: string;
  department_id: string;
  nvr_id: string;
  asset_no: string;
  serial_number: string;
  model_name: string;
  ip_address: string;
  port: number;
  manufacturer: string;
  vendor: string;
  install_date: string;
  last_working_on?: string;
  is_working?: any;
  status: number;
  type?: string;
  model?: string;
  instance_url: string | null;
  stream_url: string | null;
  roi_x: number | null;
  roi_y: number | null;
  roi_height: number | null;
  roi_width: number | null;
}

export interface AppSetting {
  id: string;
  key_name: string;
  key_value: string;
  // display_order: number;
}

export interface Student {
  id: string;
  name: string;
  gender: string;
  register_number: string;
  mobile_number: string;
  email: string;
  room_no: string;
  student_image: string;
  degree: string;
  branch: string;
  display_order: number;
}

export interface Designation {
  department_name: ReactNode;
  category_name: ReactNode;
  id: string;
  name: string;
  department_id: string;
  code: string;
  display_order: number;
}

export interface Department {
  category_name: ReactNode;
  id: string;
  name: string;
  category_id: string;
  code: string;
  display_order?: number;
}

export interface Category {
  id: string;
  name: string;
  code: string;
  display_order: number;
}

export interface Session {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
}

export interface Person {
  id: string;
  name: string;
  gender: string;
  register_number: string;
  mobile_number: string;
  email: string;
  category_id: string;
  image: string;
  department_id: string;
  designation_id: string;
  contact_person_name: string,
  contact_person_number: string,
  is_active: number,
}

export interface UserRole {
  id: string;
  name: string;
}

export interface User {
  id?: string;
  first_name: string;
  last_name: string;
  email: string;
  password?: string;
  user_role_id: string;
  notification?: string | { id: string; name: string; is_active: boolean }[];
  user_role?: {
    id: string;
    name: string;
  };
}