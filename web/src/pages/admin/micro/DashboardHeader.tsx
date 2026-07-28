import { useEffect, useState } from "react";

export default function DashboardHeader() {
    const [headerMenu, setHeaderMenu] = useState(false);
    const [clicked, setClicked] = useState(false);
    const [menuClicked, setMenuClicked] = useState('users');

    useEffect(() => {
        const add_menu = document.querySelector(`.additional-menu.${menuClicked}`),
            clickedElement = document.querySelector(`.item-${menuClicked}`),
            add_menu_container = document.querySelector('.additional-menu-container');

        add_menu && add_menu.classList.toggle('active');

        add_menu_container && add_menu_container.classList.toggle('active');

        const otherElements = ['users', 'individual', 'clubs'].filter(item => item !== menuClicked);

        otherElements.forEach(item => {
            const _menu = document.querySelector(`.additional-menu.${item}`),
                _clickedElement = document.querySelector(`.item-${item}`);
                
            if (_menu) _menu.classList.remove('active');
            if (_clickedElement) {
                _clickedElement.classList.add('hoverd');
                _clickedElement.classList.remove('active');
            }
        });

        if (clickedElement) {
            clickedElement.classList.toggle('active');
            clickedElement.classList.toggle('hoverd');
        }
    }, [menuClicked, clicked]);


    useEffect(() => {
        const headerMenu = document.querySelector('.menu');

        headerMenu && headerMenu.classList.toggle('active');
    }, [headerMenu]);

    const handleClick = (typeofMenu: string) => { 
        setClicked(!clicked);
        setMenuClicked(typeofMenu);
    }

    return (
    <div className="admin-header">
        <div className="menu-and-logo">
          <div className="logo">
            dehto
          </div>

          <div className="menu">
              <div className="menu-item item-users hoverd" onClick={() => handleClick('users')}>
                  <div className="title">Користувачі</div>
              </div>
              <div className="menu-item item-individual hoverd" onClick={() => handleClick('individual')}>
                  <div className="title">Індивідуальні заняття</div>
              </div>

              <div className="menu-item item-clubs hoverd" onClick={() => handleClick('clubs')}>
                  <div className="title">Розмовні клуби</div>
              </div>
          </div>
        </div>
      </div>
    )
}