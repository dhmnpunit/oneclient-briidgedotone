"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Search, Plus, Download, Calendar, TableProperties } from "lucide-react";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import Link from "next/link";

// Interface for task data
interface Task {
  id: string;
  title: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  dueDate: string;
  assignee: string;
  progress: number;
}

// Task data
const taskData: { [key: string]: Task[] } = {
  "To Do": [
    {
      id: "t1",
      title: "Implement Authentication System",
      category: "Mobile App Development",
      priority: "Medium",
      dueDate: "Jul 28",
      assignee: "ali",
      progress: 40
    },
    {
      id: "t2",
      title: "Content Creation for Blog",
      category: "Content Marketing",
      priority: "Low",
      dueDate: "Aug 5",
      assignee: "zeynep",
      progress: 20
    }
  ],
  "In Progress": [
    {
      id: "t3",
      title: "Design User Interface for Dashboard",
      category: "Website Redesign",
      priority: "High",
      dueDate: "Jul 25",
      assignee: "zeynep",
      progress: 60
    },
    {
      id: "t4",
      title: "Performance Optimization",
      category: "E-commerce Platform",
      priority: "Medium",
      dueDate: "Jul 30",
      assignee: "zeynep",
      progress: 50
    },
    {
      id: "t5",
      title: "Unit Testing",
      category: "Mobile App Development",
      priority: "Medium",
      dueDate: "Jul 27",
      assignee: "ali",
      progress: 30
    }
  ],
  "In Review": [
    {
      id: "t6",
      title: "API Integration with Payment Gateway",
      category: "E-commerce Platform",
      priority: "High",
      dueDate: "Jul 22",
      assignee: "zeynep",
      progress: 80
    },
    {
      id: "t7",
      title: "User Documentation",
      category: "CRM System",
      priority: "Low",
      dueDate: "Jul 29",
      assignee: "zeynep",
      progress: 75
    }
  ],
  "Completed": [
    {
      id: "t8",
      title: "Database Schema Design",
      category: "CRM System",
      priority: "High",
      dueDate: "Jul 20",
      assignee: "zeynep",
      progress: 100
    }
  ]
};

export default function TasksPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("All Priorities");

  // Function to render priority badge with appropriate color
  const renderPriorityBadge = (priority: "Low" | "Medium" | "High") => {
    const colors = {
      Low: "bg-green-100 text-green-800",
      Medium: "bg-yellow-100 text-yellow-800",
      High: "bg-red-100 text-red-800"
    };
    
    return (
      <span className={`text-xs font-medium rounded-full px-2.5 py-0.5 ${colors[priority]}`}>
        {priority}
      </span>
    );
  };

  // Function to render progress bar
  const renderProgressBar = (progress: number) => {
    return (
      <div className="w-full bg-gray-200 rounded-full h-1.5">
        <div 
          className="bg-blue-600 h-1.5 rounded-full" 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    );
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-gray-500 mt-1">Manage your team&apos;s tasks and track progress</p>
        </div>
        <div className="flex space-x-2">
          <Link href="/agency-owner/tasks-table">
            <Button variant="outline" className="border-gray-300 text-gray-700">
              <TableProperties className="h-4 w-4 mr-2" /> Table View
            </Button>
          </Link>
          <Button variant="outline" className="border-gray-300 text-gray-700">
            <Calendar className="h-4 w-4 mr-2" /> Calendar View
          </Button>
          <Button variant="outline" className="border-gray-300 text-gray-700">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="h-4 w-4 mr-2" /> Add Task
          </Button>
        </div>
      </div>

      {/* Search and filter section */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Search tasks..."
              className="pl-10 py-2 border rounded-md w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="appearance-none bg-white border rounded-md px-4 py-2 pr-8 text-sm text-gray-700 border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All Priorities</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>
      </div>

      {/* Kanban board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Object.entries(taskData).map(([status, tasks]) => (
          <div key={status} className="flex flex-col">
            {/* Column header */}
            <div className="flex justify-between items-center pb-3 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">{status}</h2>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium 
                ${status === "To Do" ? "bg-gray-100 text-gray-800" : 
                status === "In Progress" ? "bg-blue-100 text-blue-800" : 
                status === "In Review" ? "bg-yellow-100 text-yellow-800" : 
                "bg-green-100 text-green-800"}`}>
                {tasks.length}
              </span>
            </div>

            {/* Task cards container */}
            <div className="mt-3 space-y-4">
              {tasks.map((task) => (
                <Card key={task.id} className="border shadow-sm hover:shadow-md transition-shadow duration-200">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-base text-gray-900">{task.title}</h3>
                      <button className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-500 mb-3">{task.category}</p>
                    
                    <div className="flex justify-between items-center mb-3">
                      {renderPriorityBadge(task.priority)}
                      <span className="text-sm text-gray-500 flex items-center">
                        <Calendar className="h-3 w-3 mr-1" /> {task.dueDate}
                      </span>
                    </div>
                    
                    {renderProgressBar(task.progress)}
                    
                    <div className="mt-3 flex justify-between items-center">
                      <span className="text-xs text-gray-500">{task.progress}% complete</span>
                      <div className="h-7 w-7 rounded-full overflow-hidden border-2 border-white shadow-sm">
                        <Image 
                          src={`/avatars/placeholder.svg`} 
                          alt={task.assignee}
                          width={28}
                          height={28}
                          className="object-cover"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {/* Add task placeholder */}
              {status === "To Do" && (
                <div className="border border-dashed border-gray-300 rounded-lg p-3 text-center">
                  <button className="text-sm text-gray-500 hover:text-gray-700 flex items-center justify-center w-full">
                    <Plus className="h-4 w-4 mr-1" /> Add Task
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 