import React, { useEffect, useRef, useState } from "react";
import { DateRangePicker } from "react-date-range";
import {
  addDays,
  endOfMonth,
  format,
  isSameDay,
  startOfMonth,
  subMonths,
} from "date-fns";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import noImage from "../../public/assets/images/noImg.png";
import Select from "react-select";
import { Download, Eraser, ListFilterPlus } from "lucide-react";
import moment from "moment";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";
import { useSelector } from "react-redux";
import { IRootState } from "../store";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

const col = ["student_no", "student_name", "date", "time_out", "time_in"];

const AttendanceDetails = () => {
  const themeConfig = useSelector((state: IRootState) => state.themeConfig);
  const semidark = useSelector(
    (state: IRootState) => state.themeConfig.semidark,
  );
  const dark_theme = themeConfig.isDarkMode;
  const [searchText, setSearchText] = useState("");
  const [students, setStudents] = useState<any[]>([]);
  const [attList, setAttList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [dateRange, setDateRange] = useState([
    {
      startDate: new Date(),
      endDate: new Date(),
      key: "selection",
    },
  ]);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); // now changeable

  useEffect(() => {
    loadData();
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, attList, itemsPerPage]);


  const handleFirstPage = () => {
    setCurrentPage(1);
  };

  const handleLastPage = () => {
    setCurrentPage(totalPages);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
  };

  const filterData = (attList || []).filter((st: any) => {
    const text = searchText?.toLowerCase() || "";
    return (
      st.student_name?.toLowerCase().includes(text) ||
      st.register_number?.toLowerCase().includes(text) ||
      st.department_name?.toLowerCase().includes(text) ||
      st.designation_name?.toLowerCase().includes(text)
    );
  });
  // console.log("checking filter data: ", filterData);
  const totalPages = Math.ceil(filterData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filterData.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push(-1);
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push(-1);
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push(-1);
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push(-1);
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const wrapperRef = useRef(null);

  const options = students.map((student) => ({
    value: student.id,
    label: `${student.name} (${student.register_number})`,
    student: student,
  }));

  const handleChange = (selectedOption) => {
    setSelectedStudent(selectedOption);
    // console.log("Selected student:", selectedOption?.student);
  };

  const fetchAttendance = async (
    range = dateRange,
    studentOpt = selectedStudent,
    stuList = students,
  ) => {
    if (!range[0]?.startDate) {
      CommonHelper.ErrorToaster("Enter Start Date");
      return;
    } else if (!range[0]?.endDate) {
      CommonHelper.ErrorToaster("Enter End Date");
      return;
    }

    try {
      setLoading(true);

      const start_date = moment(range[0].startDate).format("YYYY-MM-DD");
      const end_date = moment(range[0].endDate).format("YYYY-MM-DD");
      const id = studentOpt?.student?.id ?? "";

      let attData;
      if (id) {
        attData = await CommonService.GetAll(
          `/AttendanceList/${start_date}/${end_date}/${id}`,
        );
      } else {
        attData = await CommonService.GetAll(
          `/AttendanceList/${start_date}/${end_date}/null`,
        );
      }

      if (!Array.isArray(attData)) {
        attData = [];
      }

      // ✅ GROUP DATA HERE & INCLUDE DEPARTMENT / DESIGNATION
      const grouped = Object.values(
        attData.reduce((acc: any, item: any) => {
          const key = `${item.person_id}_${item.date}`;

          const matchedStudent = (stuList || []).find(
            (s: any) =>
              s.id === item.person_id ||
              (s.register_number && s.register_number === item.register_number),
          );

          const deptName =
            item.department_name ||
            item.department?.name ||
            matchedStudent?.department?.name ||
            "";

          const desigName =
            item.designation_name ||
            item.designation?.name ||
            matchedStudent?.designation?.name ||
            "";

          if (!acc[key]) {
            acc[key] = {
              person_id: item.person_id,
              student_name:
                item.student_name ||
                item.name ||
                matchedStudent?.name ||
                "",
              register_number:
                item.register_number ||
                item.person_no ||
                matchedStudent?.register_number ||
                "",
              department_name: deptName,
              designation_name: desigName,
              image: item.image || matchedStudent?.image || noImage,
              date: item.date,
              workedTimes: [],
              totalMinutes: 0,
            };
          } else {
            if (!acc[key].department_name && deptName) {
              acc[key].department_name = deptName;
            }
            if (!acc[key].designation_name && desigName) {
              acc[key].designation_name = desigName;
            }
          }

          if (item.time_in && item.time_out) {
            acc[key].workedTimes.push({
              in: item.time_in,
              out: item.time_out,
            });

            const diffInSeconds = moment(item.time_out, "HH:mm:ss").diff(
              moment(item.time_in, "HH:mm:ss"),
              "seconds",
            );

            if (!isNaN(diffInSeconds) && diffInSeconds > 0) {
              acc[key].totalMinutes += Math.round(diffInSeconds / 60);
            }
          }

          return acc;
        }, {}),
      );

      // Sort records by date ascending (01-Aug-2026, 02-Aug-2026, ...)
      grouped.sort((a: any, b: any) => moment(a.date).diff(moment(b.date)));

      setAttList(grouped);
      setSearchText("");
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilter = () => {
    setSelectedStudent(null);
    const defaultRange = [
      {
        startDate: new Date(),
        endDate: new Date(),
        key: "selection",
      },
    ];
    setDateRange(defaultRange);
    fetchAttendance(defaultRange, null, students);
  };
  const isDark = document.documentElement.classList.contains("dark");

  const staticRanges = [
    {
      label: "Today",
      range: () => ({
        startDate: new Date(),
        endDate: new Date(),
      }),
      isSelected(range) {
        const definedRange = this.range();
        return (
          isSameDay(range.startDate, definedRange.startDate) &&
          isSameDay(range.endDate, definedRange.endDate)
        );
      },
    },
    {
      label: "Yesterday",
      range: () => ({
        startDate: addDays(new Date(), -1),
        endDate: addDays(new Date(), -1),
      }),
      isSelected(range) {
        const definedRange = this.range();
        return (
          isSameDay(range.startDate, definedRange.startDate) &&
          isSameDay(range.endDate, definedRange.endDate)
        );
      },
    },
    {
      label: "Last 7 Days",
      range: () => ({
        startDate: addDays(new Date(), -6),
        endDate: new Date(),
      }),
      isSelected(range) {
        const definedRange = this.range();
        return (
          isSameDay(range.startDate, definedRange.startDate) &&
          isSameDay(range.endDate, definedRange.endDate)
        );
      },
    },
    {
      label: "Last Month",
      range: () => ({
        startDate: startOfMonth(subMonths(new Date(), 1)),
        endDate: endOfMonth(subMonths(new Date(), 1)),
      }),
      isSelected(range) {
        const definedRange = this.range();
        return (
          isSameDay(range.startDate, definedRange.startDate) &&
          isSameDay(range.endDate, definedRange.endDate)
        );
      },
    },
  ];

  const formatDateRange = () => {
    const start = format(dateRange[0].startDate, "MMM dd, yyyy");
    const end = format(dateRange[0].endDate, "MMM dd, yyyy");
    return `${start} - ${end}`;
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const stuData = await CommonService.GetAll("/PersonList");
      const personList = Array.isArray(stuData) && stuData.length > 0 ? stuData : [];
      setStudents(personList);
      await fetchAttendance(dateRange, selectedStudent, personList);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    await fetchAttendance(dateRange, selectedStudent, students);
  };
  // console.log('att list state: ',attList);
  const capitalize = (text: any) => {
    return text
      .replace("_", " ")
      .replace("-", " ")
      .toLowerCase()
      .split(" ")
      .map((s: any) => s.charAt(0).toUpperCase() + s.substring(1))
      .join(" ");
  };

  const formatMinutesToHHMM = (minutes: number): string => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  };

  const exportTable = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Attendance");

    worksheet.columns = [
      { header: "Employee Name", key: "name", width: 25 },
      { header: "Registration Number", key: "reg", width: 20 },
      { header: "Department / Designation", key: "dept", width: 25 },
      { header: "Worked Time", key: "time", width: 25 },
      { header: "Worked Hours", key: "hours", width: 15 },
      { header: "OT Hours", key: "ot", width: 15 },
      { header: "Total Worked Hours", key: "total", width: 20 },
    ];

    // Header Styling (Row 1)
    const headerRow = worksheet.getRow(1);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E40AF" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });

    let lastDate = "";

    attList.forEach((stu: any) => {
      const formattedDate = moment(stu.date).format("DD-MMM-YYYY");

      // Add full-width merged Date section row if date changed
      if (formattedDate !== lastDate) {
        lastDate = formattedDate;

        const dateRow = worksheet.addRow([`Date: ${formattedDate}`]);
        const dateRowIndex = dateRow.number;
        worksheet.mergeCells(dateRowIndex, 1, dateRowIndex, 7);

        dateRow.height = 22;
        const mergedCell = worksheet.getCell(dateRowIndex, 1);
        mergedCell.font = { bold: true, color: { argb: "FF1E3A8A" }, size: 11 };
        mergedCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE0E7FF" },
        };
        mergedCell.alignment = { vertical: "middle", horizontal: "left" };

        for (let colIdx = 1; colIdx <= 7; colIdx++) {
          const c = worksheet.getCell(dateRowIndex, colIdx);
          c.border = {
            top: { style: "medium" },
            left: { style: "thin" },
            bottom: { style: "medium" },
            right: { style: "thin" },
          };
        }
      }

      const workedTime = (stu.workedTimes || [])
        .map(
          (t: any) =>
            `${moment(t.in, "HH:mm:ss").format("HH:mm")} to ${
              t.out ? moment(t.out, "HH:mm:ss").format("HH:mm") : "Ongoing"
            }`,
        )
        .join("\r\n");

      const totalHours = formatMinutesToHHMM(stu.totalMinutes);
      const otMinutes = stu.totalMinutes > 480 ? stu.totalMinutes - 480 : 0;
      const otHours = formatMinutesToHHMM(otMinutes);

      const deptDesig = [stu.department_name, stu.designation_name]
        .filter(Boolean)
        .join(" / ");

      const row = worksheet.addRow({
        name: stu.student_name,
        reg: stu.register_number,
        dept: deptDesig,
        time: workedTime,
        hours: totalHours,
        ot: otHours,
        total: totalHours,
      });

      row.eachCell((cell, colNumber) => {
        cell.alignment = {
          vertical: "top",
          horizontal: colNumber >= 5 ? "right" : "left",
          wrapText: true,
        };

        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });

      const lineCount = (workedTime.split("\r\n") || [1]).length;
      row.height = Math.max(24, lineCount * 18);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(blob, `Attendance_Report_${moment().format("YYYYMMDD_HHmmss")}.xlsx`);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
            Attendance Details
          </h2>
          <p className="text-gray-600 dark:text-white-light">
            Search attendence details of people in the organisation
          </p>
        </div>
        <div className="ltr:ml-auto rtl:mr-auto mb-6 flex items-center justify-between">
          <input
            type="text"
            className="form-input w-auto"
            placeholder="Search Employee name..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <button
            onClick={exportTable}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:bg-gray-400 disabled:text-gray-200 disabled:cursor-not-allowed"
            disabled={attList.length == 0}
          >
            <Download size={20} />
            Download Data
          </button>
        </div>
        <div className="mb-4.5 flex md:items-center md:flex-row flex-col gap-5 relative z-30">
          <div className="flex flex-wrap gap-5 items-center w-full border-2 border-gray-200 rounded-lg p-3 justify-between">
            <div className="flex items-center gap-5">
              <label className="block text-sm font-medium text-gray-700 m-0">
                Select Date
              </label>
              <div className="relative z-50" ref={wrapperRef}>
                <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="w-64 px-4 py-2 text-left bg-white border border-gray-300 rounded-lg shadow-sm hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent flex items-center justify-between dark:text-white-light dark:bg-black"
                >
                  <span className="text-gray-700">{formatDateRange()}</span>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""
                      }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {isOpen && (
                  <div className="absolute top-full left-0 mt-2 z-[9999] shadow-xl rounded-lg overflow-hidden bg-white">
                    <DateRangePicker
                      ranges={dateRange}
                      onChange={(item) => setDateRange([item.selection])}
                      staticRanges={staticRanges}
                      inputRanges={[]}
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-4 items-center">
              <label className="block text-sm font-medium text-gray-700 m-0">
                Select Employee
              </label>
              <Select
                value={selectedStudent}
                onChange={handleChange}
                options={options}
                placeholder="Search Employee by name or register number..."
                isClearable
                isSearchable
                className="react-select-container w-[250px]"
                classNamePrefix="react-select"
                styles={{
                  control: (base) => ({
                    ...base,
                    minHeight: "42px",
                    borderColor: "#d1d5db",
                    backgroundColor: dark_theme ? "#000000" : "#ffffff",
                    color: dark_theme ? "#ffffff" : "#000000",
                    "&:hover": {
                      borderColor: "#9ca3af",
                    },
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 50,
                  }),
                }}
              />
            </div>
            <button
              onClick={clearFilter}
              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2 border dark:border-white-light"
            >
              <Eraser size={20} />
              Clear filter
            </button>
            <button
              onClick={handleSubmit}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <ListFilterPlus size={20} />
              Apply filter
            </button>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden dark:bg-black">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Image
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Employee Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Registration Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Department / Designation
                  </th>
                  <th className="w-32 px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Worked Time
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Worked Hours
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    OT Hours
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Total Worked Hours
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                {(() => {
                  let lastDate = "";
                  return currentItems?.map((stu, index) => {
                    const totalHours: any = formatMinutesToHHMM(stu.totalMinutes);
                    const otMinutes =
                      stu.totalMinutes > 480 ? stu.totalMinutes - 480 : 0;
                    const otHours = formatMinutesToHHMM(otMinutes);

                    const formattedDate = moment(stu.date).format("DD-MMM-YYYY");
                    const showDateHeader = formattedDate !== lastDate;
                    if (showDateHeader) {
                      lastDate = formattedDate;
                    }

                    return (
                      <React.Fragment key={stu.id ?? index}>
                        {showDateHeader && (
                          <tr className="bg-blue-50 dark:bg-gray-800 border-y-2 border-blue-200 dark:border-gray-700">
                            <td
                              colSpan={8}
                              className="px-6 py-2.5 font-bold text-lg text-blue-800 dark:text-blue-300 tracking-wide"
                            >
                              📅 Date: {formattedDate}
                            </td>
                          </tr>
                        )}
                        <tr className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                          {/* Image */}
                          <td className="border p-3 align-top">
                            <img
                              src={stu.image}
                              alt={stu.student_name}
                              className="w-24 h-24 rounded object-cover"
                            />
                          </td>

                          {/* Name */}
                          <td className="border p-3 align-top font-semibold text-gray-900 dark:text-gray-100">
                            {stu.student_name}
                          </td>

                          {/* Register No */}
                          <td className="border p-3 align-top text-gray-700 dark:text-gray-300">
                            {stu.register_number}
                          </td>

                          {/* Dept / Designation */}
                          <td className="border p-3 align-top">
                            <div className="font-semibold text-gray-900 dark:text-gray-100">
                              {stu.department_name || "-"}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {stu.designation_name || "-"}
                            </div>
                          </td>

                          {/* Worked Time */}
                          <td className="border p-3 align-top text-sm">
                            {stu.workedTimes && stu.workedTimes.length > 0 ? (
                              stu.workedTimes.map((t: any, i: number) => (
                                <div key={i} className="whitespace-nowrap">
                                  {moment(t.in, "HH:mm:ss").format("HH:mm")} to{" "}
                                  {t.out ? moment(t.out, "HH:mm:ss").format("HH:mm") : "Ongoing"}
                                </div>
                              ))
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>

                          {/* Worked Hours */}
                          <td className="border p-3 align-top font-semibold text-base text-right text-gray-800 dark:text-gray-200">
                            {totalHours}
                          </td>

                          {/* OT Hours */}
                          <td className="border p-3 align-top font-semibold text-base text-right text-gray-800 dark:text-gray-200">
                            {otHours}
                          </td>

                          {/* Total Worked */}
                          <td className="border p-3 align-top font-bold text-base text-right text-blue-600 dark:text-blue-400">
                            {totalHours}
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
          {filterData.length > 0 && (
            <div className="flex items-center justify-between m-3 px-4 dark:text-white-light dark:bg-black flex-wrap gap-3">
              {/* LEFT SIDE: items per page + entries text */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-700 dark:text-white-light whitespace-nowrap">
                    Show
                  </label>
                  <select
                    value={itemsPerPage}
                    onChange={handleItemsPerPageChange}
                    className="px-2 py-1 border rounded-lg text-sm text-gray-600 dark:text-white-light dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <span className="text-sm text-gray-700 dark:text-white-light whitespace-nowrap">
                    entries
                  </span>
                </div>

                <div className="text-sm text-gray-700 dark:text-white-light">
                  Showing {indexOfFirstItem + 1} to{" "}
                  {Math.min(indexOfLastItem, filterData.length)} of{" "}
                  {filterData.length} entries
                </div>
              </div>

              {/* RIGHT SIDE: << < page numbers > >> */}
              <ul className="inline-flex items-center gap-1">
                <li>
                  <button
                    type="button"
                    onClick={handleFirstPage}
                    disabled={currentPage === 1}
                    className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === 1
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                      }`}
                  >
                    {"<<"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                    className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === 1
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                      }`}
                  >
                    {"<"}
                  </button>
                </li>

                {getPageNumbers().map((pageNum, index) => (
                  <li key={index}>
                    {pageNum === -1 ? (
                      <span className="flex justify-center px-3.5 py-2">...</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === pageNum
                          ? "text-primary border-primary dark:border-primary dark:text-white-light"
                          : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                          }`}
                      >
                        {pageNum}
                      </button>
                    )}
                  </li>
                ))}

                <li>
                  <button
                    type="button"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === totalPages
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                      }`}
                  >
                    {">"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleLastPage}
                    disabled={currentPage === totalPages}
                    className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === totalPages
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                      }`}
                  >
                    {">>"}
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendanceDetails;
